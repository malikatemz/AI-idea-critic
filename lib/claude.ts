import Anthropic from "@anthropic-ai/sdk";

const MODEL = "claude-sonnet-4-20250514";
const MAX_TOKENS = 1_800;

const SCORE_FIELDS = [
  "problem",
  "market",
  "competition",
  "business_model",
  "feasibility",
  "founder_fit"
] as const;

type ScoreField = (typeof SCORE_FIELDS)[number];

export type RiskSeverity = "dealbreaker" | "serious" | "speedbump";

export interface CritiqueRequest {
  idea: string;
  contrarian: boolean;
}

export interface Critique {
  steelman: string;
  scores: Record<ScoreField, number>;
  risks: Array<{
    label: string;
    severity: RiskSeverity;
  }>;
  killer_questions: string[];
  precedents: Array<{
    company: string;
    outcome: string;
  }>;
  next_steps: string[];
}

class CritiqueValidationError extends Error {}

function getClient(): Anthropic {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    throw new Error(
      "Missing ANTHROPIC_API_KEY. Add it to your local .env.local file before using the critique API."
    );
  }

  return new Anthropic({ apiKey });
}

function buildSystemPrompt(contrarian: boolean): string {
  const framing = contrarian
    ? [
        "Assume this idea will fail unless unusually strong evidence suggests otherwise.",
        "Argue from a failure-first frame and highlight why traction, economics, or execution would likely break down.",
        "Still write a fair steelman for the strongest possible version of the idea."
      ].join(" ")
    : [
        "Be rigorous but fair.",
        "Stress-test the idea like an experienced investor-operator who wants to surface the sharpest weaknesses without being cynical."
      ].join(" ");

  return [
    "You are AI Idea Critic, a sharp startup critic who returns only JSON.",
    framing,
    "Respond with a single raw JSON object and nothing else.",
    "Do not use markdown, code fences, prose before the JSON, or trailing commentary.",
    "Use this exact top-level shape: steelman, scores, risks, killer_questions, precedents, next_steps.",
    "Scores must be integers from 1 to 10.",
    "risks must contain at most 3 items.",
    "killer_questions must contain 3 to 5 strings.",
    "precedents must contain exactly 2 objects.",
    "next_steps must contain exactly 3 concrete actions that can be completed within 2 weeks.",
    "Keep every field specific, concise, and useful."
  ].join(" ");
}

function buildCritiquePrompt(idea: string): string {
  return [
    "Critique the following startup, product, or business idea.",
    "Use realistic market reasoning, competitive context, and practical execution judgment.",
    "If uncertainty exists, make the most reasonable assumption instead of refusing.",
    "",
    "Idea:",
    idea.trim()
  ].join("\n");
}

function buildRepairPrompt(rawResponse: string, issue: string): string {
  return [
    "Repair the following response into valid JSON that matches the required schema exactly.",
    "Preserve the original meaning where possible, but fix structure, counts, types, and enum values.",
    "Return raw JSON only.",
    "",
    "Schema requirements:",
    "- steelman: string",
    "- scores: object with integer fields problem, market, competition, business_model, feasibility, founder_fit (all 1-10)",
    "- risks: array of up to 3 objects with label and severity where severity is dealbreaker, serious, or speedbump",
    "- killer_questions: array of 3 to 5 strings",
    "- precedents: array of exactly 2 objects with company and outcome",
    "- next_steps: array of exactly 3 strings doable within 2 weeks",
    "",
    `Validation issue: ${issue}`,
    "",
    "Original response:",
    rawResponse
  ].join("\n");
}

function extractResponseText(message: Awaited<ReturnType<Anthropic["messages"]["create"]>>): string {
  if ("content" in message) {
    return message.content
      .filter((block): block is Extract<(typeof message.content)[number], { type: "text" }> => {
        return block.type === "text";
      })
      .map((block) => block.text)
      .join("")
      .trim();
  }

  return "";
}

function extractLikelyJson(raw: string): string {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced?.[1] ?? raw;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");

  if (start !== -1 && end !== -1 && end > start) {
    return candidate.slice(start, end + 1).trim();
  }

  return candidate.trim();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asNonEmptyString(value: unknown, field: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new CritiqueValidationError(`${field} must be a non-empty string.`);
  }

  return value.trim();
}

function asScore(value: unknown, field: ScoreField): number {
  const numeric = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;

  if (!Number.isFinite(numeric)) {
    throw new CritiqueValidationError(`scores.${field} must be a number.`);
  }

  const rounded = Math.round(numeric);
  return Math.min(10, Math.max(1, rounded));
}

function asSeverity(value: unknown): RiskSeverity | null {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim().toLowerCase();

  if (normalized === "dealbreaker" || normalized.includes("deal")) {
    return "dealbreaker";
  }

  if (normalized === "serious" || normalized.includes("serious") || normalized === "high") {
    return "serious";
  }

  if (normalized === "speedbump" || normalized.includes("speed") || normalized === "minor" || normalized === "low") {
    return "speedbump";
  }

  return null;
}

function asStringList(value: unknown, field: string): string[] {
  if (!Array.isArray(value)) {
    throw new CritiqueValidationError(`${field} must be an array.`);
  }

  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalizeCritique(data: unknown): Critique {
  if (!isRecord(data)) {
    throw new CritiqueValidationError("Critique must be a JSON object.");
  }

  const scoresInput = data.scores;
  if (!isRecord(scoresInput)) {
    throw new CritiqueValidationError("scores must be an object.");
  }

  const scores = SCORE_FIELDS.reduce<Record<ScoreField, number>>((result, field) => {
    result[field] = asScore(scoresInput[field], field);
    return result;
  }, {} as Record<ScoreField, number>);

  const risks =
    Array.isArray(data.risks) && data.risks.length > 0
      ? data.risks
          .filter(isRecord)
          .map((risk) => {
            const label = typeof risk.label === "string" ? risk.label.trim() : "";
            const severity = asSeverity(risk.severity);

            if (!label || !severity) {
              return null;
            }

            return { label, severity };
          })
          .filter((risk): risk is Critique["risks"][number] => risk !== null)
          .slice(0, 3)
      : [];

  const killerQuestions = asStringList(data.killer_questions, "killer_questions").slice(0, 5);
  const precedentsInput = data.precedents;
  const nextSteps = asStringList(data.next_steps, "next_steps").slice(0, 3);

  if (!Array.isArray(precedentsInput)) {
    throw new CritiqueValidationError("precedents must be an array.");
  }

  const precedents = precedentsInput
    .filter(isRecord)
    .map((precedent) => ({
      company: typeof precedent.company === "string" ? precedent.company.trim() : "",
      outcome: typeof precedent.outcome === "string" ? precedent.outcome.trim() : ""
    }))
    .filter((precedent) => precedent.company && precedent.outcome)
    .slice(0, 2);

  if (killerQuestions.length < 3) {
    throw new CritiqueValidationError("killer_questions must contain at least 3 items.");
  }

  if (precedents.length !== 2) {
    throw new CritiqueValidationError("precedents must contain exactly 2 items.");
  }

  if (nextSteps.length !== 3) {
    throw new CritiqueValidationError("next_steps must contain exactly 3 items.");
  }

  return {
    steelman: asNonEmptyString(data.steelman, "steelman"),
    scores,
    risks,
    killer_questions: killerQuestions,
    precedents,
    next_steps: nextSteps
  };
}

function parseCritique(raw: string): Critique {
  try {
    const parsed = JSON.parse(extractLikelyJson(raw)) as unknown;
    return normalizeCritique(parsed);
  } catch (error) {
    if (error instanceof CritiqueValidationError) {
      throw error;
    }

    throw new CritiqueValidationError(
      error instanceof Error ? error.message : "Claude returned invalid JSON."
    );
  }
}

async function requestText({
  system,
  prompt
}: {
  system: string;
  prompt: string;
}): Promise<string> {
  const client = getClient();
  const message = await client.messages.create({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    system,
    messages: [{ role: "user", content: prompt }]
  });

  if (message.stop_reason === "refusal") {
    throw new Error("Claude refused to critique the idea.");
  }

  if (message.stop_reason === "max_tokens") {
    throw new Error("Claude response was truncated before completing the critique.");
  }

  const text = extractResponseText(message);

  if (!text) {
    throw new Error("Claude returned an empty response.");
  }

  return text;
}

async function generateCritiqueObject(input: CritiqueRequest): Promise<Critique> {
  const system = buildSystemPrompt(input.contrarian);
  const prompt = buildCritiquePrompt(input.idea);
  const firstResponse = await requestText({ system, prompt });

  try {
    return parseCritique(firstResponse);
  } catch (error) {
    const issue =
      error instanceof Error ? error.message : "The response did not match the required critique schema.";

    const repairedResponse = await requestText({
      system: "You are a strict JSON repair assistant.",
      prompt: buildRepairPrompt(firstResponse, issue)
    });

    return parseCritique(repairedResponse);
  }
}

function streamJson(value: Critique): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const json = JSON.stringify(value);
  const chunkSize = 128;
  let offset = 0;

  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (offset >= json.length) {
        controller.close();
        return;
      }

      const chunk = json.slice(offset, offset + chunkSize);
      offset += chunkSize;
      controller.enqueue(encoder.encode(chunk));
    }
  });
}

export async function generateCritiqueStream(input: CritiqueRequest): Promise<ReadableStream<Uint8Array>> {
  const critique = await generateCritiqueObject(input);
  return streamJson(critique);
}

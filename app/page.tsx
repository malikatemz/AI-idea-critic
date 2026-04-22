"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import CritiqueDisplay from "@/components/CritiqueDisplay";
import IdeaForm from "@/components/IdeaForm";
import type { Critique } from "@/lib/claude";

async function readResponseStream(response: Response): Promise<string> {
  if (!response.body) {
    return response.text();
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let result = "";

  while (true) {
    const { done, value } = await reader.read();

    if (done) {
      break;
    }

    result += decoder.decode(value, { stream: true });
  }

  result += decoder.decode();
  return result;
}

export default function HomePage() {
  const [idea, setIdea] = useState("");
  const [contrarian, setContrarian] = useState(false);
  const [critique, setCritique] = useState<Critique | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modeLabel, setModeLabel] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedIdea = idea.trim();

    if (!trimmedIdea) {
      setError("Enter an idea before asking for a critique.");
      setCritique(null);
      return;
    }

    setError(null);
    setCritique(null);
    setModeLabel(contrarian ? "Contrarian mode" : "Balanced mode");
    setIsLoading(true);

    try {
      const response = await fetch("/api/critique", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          idea: trimmedIdea,
          contrarian
        })
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(payload?.error ?? "The critique request failed.");
      }

      const rawJson = await readResponseStream(response);
      const parsed = JSON.parse(rawJson) as Critique;
      setCritique(parsed);
    } catch (submissionError) {
      setModeLabel(null);
      setError(
        submissionError instanceof Error
          ? submissionError.message
          : "Something went wrong while generating the critique."
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="mx-auto max-w-7xl">
        <section className="mb-8 rounded-[2.25rem] border border-white/10 bg-[rgba(8,17,31,0.56)] px-6 py-8 shadow-[0_24px_80px_rgba(2,6,23,0.35)] backdrop-blur sm:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full border border-cyan-300/25 bg-cyan-300/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-cyan-100">
              Claude-powered
            </span>
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-slate-300">
              Stateless web app
            </span>
          </div>

          <div className="mt-5 grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
            <div>
              <h1 className="max-w-4xl text-4xl font-semibold tracking-tight text-white sm:text-5xl lg:text-6xl">
                A sharper way to hear why your idea might not work.
              </h1>
              <p className="mt-4 max-w-3xl text-base leading-8 text-slate-300 sm:text-lg">
                Drop in a startup concept and get a brutally useful critique: strongest case,
                six scores, key risks, killer questions, comparable precedents, and the next
                three moves worth making.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
              {[
                ["6 dimensions", "Problem, market, competition, business model, feasibility, founder fit."],
                ["Risk-coded", "Dealbreakers, serious warnings, and speedbumps are separated visually."],
                ["2-week plan", "You leave with three concrete tests instead of generic advice."]
              ].map(([title, body]) => (
                <div
                  key={title}
                  className="rounded-[1.5rem] border border-white/10 bg-slate-950/45 p-4"
                >
                  <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-cyan-100">
                    {title}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-slate-300">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-[420px_minmax(0,1fr)] lg:items-start">
          <div className="lg:sticky lg:top-8">
            <IdeaForm
              idea={idea}
              contrarian={contrarian}
              isLoading={isLoading}
              error={error}
              onIdeaChange={setIdea}
              onContrarianChange={setContrarian}
              onSubmit={handleSubmit}
            />
          </div>

          <CritiqueDisplay critique={critique} isLoading={isLoading} modeLabel={modeLabel} />
        </div>
      </div>
    </main>
  );
}

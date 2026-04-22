import { NextResponse } from "next/server";
import { generateCritiqueStream } from "@/lib/claude";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

export async function POST(request: Request) {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return badRequest("Request body must be valid JSON.");
  }

  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    return badRequest("Request body must be an object.");
  }

  const { idea, contrarian } = payload as {
    idea?: unknown;
    contrarian?: unknown;
  };

  if (typeof idea !== "string" || !idea.trim()) {
    return badRequest("Idea text is required.");
  }

  // contrarian is optional — defaults to false if omitted or wrong type
  const contrarianBool = typeof contrarian === "boolean" ? contrarian : false;

  try {
    const stream = await generateCritiqueStream({
      idea: idea.trim(),
      contrarian: contrarianBool
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store"
      }
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to generate critique right now.";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}

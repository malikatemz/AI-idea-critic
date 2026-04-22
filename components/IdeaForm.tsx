import type { FormEvent } from "react";

interface IdeaFormProps {
  idea: string;
  contrarian: boolean;
  isLoading: boolean;
  error: string | null;
  onIdeaChange: (value: string) => void;
  onContrarianChange: (value: boolean) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export default function IdeaForm({
  idea,
  contrarian,
  isLoading,
  error,
  onIdeaChange,
  onContrarianChange,
  onSubmit
}: IdeaFormProps) {
  return (
    <form
      onSubmit={onSubmit}
      className="rounded-[2rem] border border-white/10 bg-[var(--panel)] p-6 shadow-[0_24px_80px_rgba(2,6,23,0.45)] backdrop-blur"
    >
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-200/70">
          Input
        </p>
        <h2 className="text-2xl font-semibold text-white">Pitch the idea.</h2>
        <p className="text-sm leading-6 text-slate-300">
          Describe the product, user, wedge, and how you think it makes money. More detail
          usually leads to sharper criticism.
        </p>
      </div>

      <div className="mt-6 space-y-5">
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-200">Your idea</span>
          <textarea
            value={idea}
            onChange={(event) => onIdeaChange(event.target.value)}
            placeholder="Example: An AI co-pilot for independent accountants that turns messy client inboxes into ready-to-file monthly books."
            className="min-h-52 w-full rounded-[1.5rem] border border-white/10 bg-slate-950/65 px-4 py-4 text-base text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-cyan-300/50 focus:ring-2 focus:ring-cyan-300/20 disabled:cursor-not-allowed disabled:opacity-70"
            disabled={isLoading}
          />
        </label>

        <label className="flex items-start gap-4 rounded-[1.5rem] border border-white/10 bg-slate-950/55 p-4">
          <button
            type="button"
            role="switch"
            aria-checked={contrarian}
            aria-label="Toggle contrarian mode"
            onClick={() => onContrarianChange(!contrarian)}
            disabled={isLoading}
            className={`relative mt-0.5 inline-flex h-7 w-12 shrink-0 rounded-full border transition ${
              contrarian
                ? "border-amber-300/40 bg-amber-400/30"
                : "border-white/10 bg-white/10"
            } disabled:cursor-not-allowed disabled:opacity-70`}
          >
            <span
              className={`absolute top-0.5 h-[22px] w-[22px] rounded-full bg-white shadow transition ${
                contrarian ? "left-6" : "left-0.5"
              }`}
            />
          </button>

          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-100">Contrarian mode</span>
              <span className="rounded-full border border-amber-300/25 bg-amber-300/10 px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.18em] text-amber-200">
                Failure-first
              </span>
            </div>
            <p className="text-sm leading-6 text-slate-300">
              Claude will assume the idea fails and argue from that frame, while still giving
              you a fair steelman.
            </p>
          </div>
        </label>

        {error ? (
          <div className="rounded-2xl border border-red-400/25 bg-red-500/10 px-4 py-3 text-sm text-red-100">
            {error}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={isLoading}
          className="inline-flex w-full items-center justify-center rounded-full bg-gradient-to-r from-cyan-300 via-teal-300 to-emerald-300 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:scale-[1.01] hover:shadow-[0_18px_40px_rgba(94,234,212,0.18)] disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:scale-100"
        >
          {isLoading ? "Critiquing..." : "Critique this idea"}
        </button>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs uppercase tracking-[0.18em] text-slate-400">
        <span>Stateless</span>
        <span>No auth</span>
        <span>No storage</span>
      </div>
    </form>
  );
}

import type { Critique } from "@/lib/claude";
import RiskBadge from "./RiskBadge";
import ScoreCard from "./ScoreCard";

interface CritiqueDisplayProps {
  critique: Critique | null;
  isLoading: boolean;
  modeLabel: string | null;
}

function SkeletonBlock({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-full bg-white/10 ${className}`} />;
}

function LoadingState() {
  return (
    <div className="space-y-6">
      <section className="rounded-[2rem] border border-white/10 bg-[var(--panel)] p-6 backdrop-blur">
        <SkeletonBlock className="h-4 w-32" />
        <div className="mt-4 space-y-3">
          <div className="h-5 w-3/4 animate-pulse rounded-full bg-white/10" />
          <div className="h-5 w-full animate-pulse rounded-full bg-white/10" />
          <div className="h-5 w-5/6 animate-pulse rounded-full bg-white/10" />
        </div>
      </section>

      <section className="rounded-[2rem] border border-white/10 bg-[var(--panel)] p-6 backdrop-blur">
        <SkeletonBlock className="h-4 w-36" />
        <div className="mt-5 space-y-4">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="space-y-2">
              <div className="flex justify-between">
                <div className="h-4 w-28 animate-pulse rounded-full bg-white/10" />
                <div className="h-4 w-10 animate-pulse rounded-full bg-white/10" />
              </div>
              <div className="h-3 animate-pulse rounded-full bg-white/10" />
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-[2rem] border border-white/10 bg-[var(--panel)] p-6 backdrop-blur"
          >
            <SkeletonBlock className="h-4 w-28" />
            <div className="mt-4 space-y-3">
              <div className="h-4 w-full animate-pulse rounded-full bg-white/10" />
              <div className="h-4 w-11/12 animate-pulse rounded-full bg-white/10" />
              <div className="h-4 w-4/5 animate-pulse rounded-full bg-white/10" />
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

function EmptyState() {
  return (
    <section className="rounded-[2rem] border border-dashed border-white/15 bg-[var(--panel)] p-8 backdrop-blur">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-200/70">
        Output
      </p>
      <h2 className="mt-3 text-3xl font-semibold text-white">Your critique lands here.</h2>
      <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300">
        Submit an idea to get a steelman, six scored dimensions, up to three key risks,
        killer questions, two precedents, and a short two-week action plan.
      </p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {[
          "Pressure-test the actual problem and customer pain.",
          "Spot thin markets, crowded categories, and weak moats.",
          "Expose hidden business model and execution risks.",
          "Turn the critique into three concrete next steps."
        ].map((item) => (
          <div
            key={item}
            className="rounded-[1.5rem] border border-white/10 bg-slate-950/45 p-4 text-sm leading-6 text-slate-200"
          >
            {item}
          </div>
        ))}
      </div>
    </section>
  );
}

function Section({
  title,
  eyebrow,
  children
}: {
  title: string;
  eyebrow: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-[2rem] border border-white/10 bg-[var(--panel)] p-6 backdrop-blur">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-200/70">
        {eyebrow}
      </p>
      <h3 className="mt-2 text-2xl font-semibold text-white">{title}</h3>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default function CritiqueDisplay({
  critique,
  isLoading,
  modeLabel
}: CritiqueDisplayProps) {
  if (isLoading) {
    return <LoadingState />;
  }

  if (!critique) {
    return <EmptyState />;
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[2rem] border border-cyan-300/15 bg-[var(--panel-strong)] p-6 shadow-[0_24px_80px_rgba(2,6,23,0.35)] backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-200/70">
              Result
            </p>
            <h2 className="mt-2 text-3xl font-semibold text-white">Structured critique</h2>
          </div>
          {modeLabel ? (
            <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-cyan-100">
              {modeLabel}
            </span>
          ) : null}
        </div>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-300">
          Read the steelman first, then scan the scores and risks before deciding which next
          steps deserve the next two weeks of effort.
        </p>
      </section>

      <Section eyebrow="Best Case" title="Steelman">
        <p className="text-sm leading-7 text-slate-200">{critique.steelman}</p>
      </Section>

      <Section eyebrow="Scorecard" title="Signal by dimension">
        <ScoreCard scores={critique.scores} />
      </Section>

      <div className="grid gap-6 xl:grid-cols-2">
        <Section eyebrow="Risks" title="What could break">
          {critique.risks.length ? (
            <div className="space-y-3">
              {critique.risks.map((risk) => (
                <div
                  key={`${risk.label}-${risk.severity}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-[1.25rem] border border-white/10 bg-slate-950/45 px-4 py-3"
                >
                  <p className="text-sm leading-6 text-slate-200">{risk.label}</p>
                  <RiskBadge severity={risk.severity} />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm leading-7 text-slate-300">
              Claude did not flag any standout risks beyond the general critique.
            </p>
          )}
        </Section>

        <Section eyebrow="Questions" title="Killer questions">
          <ol className="space-y-3">
            {critique.killer_questions.map((question) => (
              <li
                key={question}
                className="rounded-[1.25rem] border border-white/10 bg-slate-950/45 px-4 py-3 text-sm leading-6 text-slate-200"
              >
                {question}
              </li>
            ))}
          </ol>
        </Section>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Section eyebrow="Precedents" title="Closest comps">
          <div className="space-y-4">
            {critique.precedents.map((precedent) => (
              <article
                key={`${precedent.company}-${precedent.outcome}`}
                className="rounded-[1.5rem] border border-white/10 bg-slate-950/45 p-4"
              >
                <h4 className="text-lg font-semibold text-white">{precedent.company}</h4>
                <p className="mt-2 text-sm leading-6 text-slate-300">{precedent.outcome}</p>
              </article>
            ))}
          </div>
        </Section>

        <Section eyebrow="Execution" title="Next two weeks">
          <ol className="space-y-3">
            {critique.next_steps.map((step) => (
              <li
                key={step}
                className="rounded-[1.25rem] border border-emerald-300/15 bg-emerald-400/5 px-4 py-3 text-sm leading-6 text-slate-200"
              >
                {step}
              </li>
            ))}
          </ol>
        </Section>
      </div>
    </div>
  );
}

import type { Critique } from "@/lib/claude";

const LABELS: Record<keyof Critique["scores"], string> = {
  problem: "Problem",
  market: "Market",
  competition: "Competition",
  business_model: "Business model",
  feasibility: "Feasibility",
  founder_fit: "Founder fit"
};

interface ScoreCardProps {
  scores: Critique["scores"];
}

export default function ScoreCard({ scores }: ScoreCardProps) {
  return (
    <div className="space-y-4">
      {Object.entries(scores).map(([key, score]) => (
        <div key={key} className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-slate-200">
              {LABELS[key as keyof Critique["scores"]]}
            </span>
            <span className="text-sm font-semibold text-cyan-200">{score}/10</span>
          </div>

          <div className="h-3 overflow-hidden rounded-full bg-white/[0.08]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-300 via-teal-300 to-emerald-300 transition-[width]"
              style={{ width: `${Math.min(10, Math.max(0, score)) * 10}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

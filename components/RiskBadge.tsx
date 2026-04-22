import type { RiskSeverity } from "@/lib/claude";

const STYLES: Record<RiskSeverity, string> = {
  dealbreaker: "border-red-400/30 bg-red-500/15 text-red-100",
  serious: "border-amber-300/30 bg-amber-400/15 text-amber-100",
  speedbump: "border-emerald-400/30 bg-emerald-400/15 text-emerald-100"
};

interface RiskBadgeProps {
  severity: RiskSeverity;
}

export default function RiskBadge({ severity }: RiskBadgeProps) {
  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] ${STYLES[severity]}`}
    >
      {severity}
    </span>
  );
}

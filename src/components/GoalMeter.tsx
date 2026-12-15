export default function GoalMeter({ raised, goal }: { raised: number; goal: number }) {
  const pct = goal > 0 ? Math.min(100, Math.round((raised / goal) * 100)) : 0;
  return (
    <div>
      <div className="goal-meter h-3 w-full overflow-hidden rounded-full" style={{ background: "var(--color-line)" }}>
        <div className="goal-meter-fill h-full rounded-full" style={{ width: `${pct}%`, background: "var(--color-primary)" }} />
      </div>
      <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>
        {raised.toLocaleString()} raised{goal > 0 ? ` of ${goal.toLocaleString()} (${pct}%)` : ""}
      </p>
    </div>
  );
}

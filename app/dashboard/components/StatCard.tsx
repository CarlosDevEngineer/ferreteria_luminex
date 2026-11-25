export function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow transition-all hover:shadow-lg">
      <p className="text-sm font-semibold text-gray-800">{label}</p>
      <p className="mt-2 text-3xl font-bold text-gray-800">{value}</p>
      {hint && <p className="mt-1 text-xs text-gray-400">{hint}</p>}
    </div>
  );
}
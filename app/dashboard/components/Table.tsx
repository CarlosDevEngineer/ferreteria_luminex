export function Table({ headers, children }: { headers: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl bg-white shadow">
      <table className="w-full whitespace-nowrap text-left">
        <thead>
          <tr className="tabla-cabecera bg-gray-800">
            {headers.map((h) => (
              <th key={h} className="px-6 py-4 text-left text-sm font-semibold uppercase text-white">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">{children}</tbody>
      </table>
    </div>
  );
}

export function EmptyRow({ colSpan }: { colSpan: number }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-6 py-8 text-center text-gray-400">
        Sin registros.
      </td>
    </tr>
  );
}

export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold text-gray-800">{title}</h1>
      {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
    </div>
  );
}

export function Badge({ children, tone = "slate" }: { children: React.ReactNode; tone?: "slate" | "green" | "red" | "amber" }) {
  const tones: Record<string, string> = {
    slate: "bg-gray-100 text-gray-700",
    green: "bg-green-100 text-green-800",
    red: "bg-red-100 text-red-800",
    amber: "bg-yellow-100 text-yellow-800",
  };
  return (
    <span className={`inline-block rounded-full px-2 py-1 text-xs ${tones[tone]}`}>{children}</span>
  );
}
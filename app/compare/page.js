import { db } from "@/lib/db";
import { estimate } from "@/lib/engine";

export const dynamic = "force-dynamic";

const money = (n) => "₹" + Math.round(n).toLocaleString("en-IN");

export default async function Compare({ searchParams }) {
  const { a, b } = await searchParams;
  const sql = await db();
  const rows = await sql`SELECT id, input FROM scenarios ORDER BY created_at DESC LIMIT 50`;
  const picked = [a, b].map((id) => rows.find((r) => r.id === id));
  const ready = picked[0] && picked[1];
  const results = ready ? picked.map((p) => estimate(p.input)) : [];

  const select = (name, value) => (
    <select name={name} defaultValue={value || ""} className="rounded border bg-background p-2">
      <option value="">Choose a scenario</option>
      {rows.map((r) => <option key={r.id} value={r.id}>{r.input.name} ({r.id})</option>)}
    </select>
  );

  const lines = ready ? [
    ["Recommendation", ...results.map((r) => `${r.recommendation.service}, ${r.recommendation.deployment}`)],
    ...[...results[0].options, results[0].mixedPlan].map((o) => [
      o.label,
      ...results.map((r) => money([...r.options, r.mixedPlan].find((x) => x.key === o.key).total)),
    ]),
    ["IaaS waste at fixed peak", ...results.map((r) => r.elasticity.iaas.wastePercent + "%")],
    ["IaaS SLA breach hours", ...results.map((r) => r.elasticity.iaas.breachHours.length)],
  ] : [];

  return (
    <>
      <h1 className="text-2xl font-bold">Compare two scenarios</h1>
      <form className="mt-4 flex flex-wrap gap-3">
        {select("a", a)}
        {select("b", b)}
        <button className="rounded bg-blue-600 px-4 py-2 text-white">Compare</button>
      </form>
      {ready && (
        <table className="mt-6 w-full text-left">
          <thead><tr className="border-b"><th></th>{picked.map((p, i) => <th key={i}>{p.input.name}</th>)}</tr></thead>
          <tbody>
            {lines.map(([label, x, y]) => (
              <tr key={label} className="border-b"><td className="py-1">{label}</td><td>{x}</td><td>{y}</td></tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}

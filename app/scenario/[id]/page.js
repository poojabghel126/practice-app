import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { estimate } from "@/lib/engine";
import Results from "../../components/Results";

export const dynamic = "force-dynamic";

export default async function Scenario({ params }) {
  const { id } = await params;
  const sql = await db();
  const [row] = await sql`SELECT input FROM scenarios WHERE id = ${id}`;
  if (!row) notFound();
  const s = row.input;
  return (
    <>
      <h1 className="text-2xl font-bold">{s.name}</h1>
      <p>{s.users} users · {s.storageGb} GB storage · {s.transferGb} GB data out · OS control: {s.osControl ? "yes" : "no"} · On campus: {s.onCampus ? "yes" : "no"}</p>
      <p className="text-sm">Traffic: {s.traffic.join(", ")}</p>
      <Results result={estimate(s)} />
    </>
  );
}

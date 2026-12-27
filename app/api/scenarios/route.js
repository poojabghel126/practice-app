import { clean } from "@/lib/engine";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(request) {
  let input;
  try {
    input = clean(await request.json());
  } catch (error) {
    return Response.json({ error: error.message }, { status: 400 });
  }
  try {
    const sql = await db();
    const id = crypto.randomUUID().slice(0, 8);
    await sql`INSERT INTO scenarios (id, input) VALUES (${id}, ${JSON.stringify(input)})`;
    return Response.json({ id }, { status: 201 });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Could not save. Check the database connection." }, { status: 500 });
  }
}

export async function GET() {
  try {
    const sql = await db();
    const rows = await sql`SELECT id, input->>'name' AS name FROM scenarios ORDER BY created_at DESC LIMIT 50`;
    return Response.json(rows);
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Could not load scenarios." }, { status: 500 });
  }
}

import { clean, estimate } from "@/lib/engine";

export async function POST(request) {
  try {
    const input = clean(await request.json());
    return Response.json(estimate(input));
  } catch (error) {
    return Response.json({ error: error.message }, { status: 400 });
  }
}

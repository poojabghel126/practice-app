import { ROLL_NO } from "@/config";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({
    roll_no: ROLL_NO,
    problem: 2,
    commit: (process.env.VERCEL_GIT_COMMIT_SHA || "local").slice(0, 7),
  });
}

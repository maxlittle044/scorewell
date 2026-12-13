import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * Daily database ping, called by the Vercel cron in vercel.json.
 *
 * Supabase's free tier pauses a project after about a week with no database activity, and a
 * paused project takes the whole site down: every page that queries Postgres errors, and so
 * does the build, which reads content while collecting page data. Staging sees too little
 * traffic to stay awake on its own, so this runs one trivial query a day to reset the timer.
 *
 * When CRON_SECRET is set in Vercel, Vercel sends it as a bearer token on cron calls and
 * anything without it is refused. Unset, the route stays open — it reveals nothing and costs
 * one `SELECT 1`, so that is a safe fallback rather than a hole.
 */

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[keep-alive] database ping failed", error);
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}

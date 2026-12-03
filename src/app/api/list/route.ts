import { NextResponse } from "next/server";
import { getState, mutate } from "@/lib/store";
import type { Op } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const state = await getState();
  return NextResponse.json(state, {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(req: Request) {
  let op: Op;
  try {
    op = (await req.json()) as Op;
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  if (!op || typeof op.type !== "string")
    return NextResponse.json({ error: "bad op" }, { status: 400 });
  const state = await mutate(op);
  return NextResponse.json(state, {
    headers: { "Cache-Control": "no-store" },
  });
}

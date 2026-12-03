import { NextResponse } from "next/server";

export const revalidate = 1800; // 30 min

// KRW per 1 unit of currency
const FALLBACK = { usdKrw: 1380, mntKrw: 0.4, source: "fallback" };

export async function GET() {
  try {
    const r = await fetch("https://open.er-api.com/v6/latest/USD", {
      next: { revalidate: 1800 },
    });
    if (!r.ok) throw new Error("rate fetch failed");
    const data = await r.json();
    const rates = data?.rates ?? {};
    const usdKrw = Number(rates.KRW);
    const usdMnt = Number(rates.MNT);
    if (!usdKrw || !usdMnt) throw new Error("missing rates");
    return NextResponse.json(
      {
        usdKrw,
        mntKrw: usdKrw / usdMnt, // KRW per 1 MNT
        updated: Date.now(),
        source: "open.er-api.com",
      },
      { headers: { "Cache-Control": "s-maxage=1800, stale-while-revalidate" } }
    );
  } catch {
    return NextResponse.json({ ...FALLBACK, updated: Date.now() });
  }
}

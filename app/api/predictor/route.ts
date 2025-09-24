import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const file = form.get("file") as File | null;
    if (!file) {
      return NextResponse.json({ error: "file is required" }, { status: 400 });
    }

    const fd = new FormData();
    fd.append("file", new Blob([await file.arrayBuffer()], { type: file.type }), file.name);

    const r = await fetch(`${process.env.PREDICTOR_URL}/v1/predict`, { method: "POST", body: fd });
    const data = await r.json();
    return NextResponse.json(data, { status: r.status });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Predictor failed" }, { status: 500 });
  }
}
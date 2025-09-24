import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
export const dynamic = "force-dynamic";

export async function GET() {
  const buf = await readFile(process.cwd() + "/data/catalog.json", "utf-8");
  const items = JSON.parse(buf);
  return NextResponse.json({ items });
}
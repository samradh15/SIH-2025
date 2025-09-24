import { NextResponse } from "next/server";
import { getOceans, getEDNA } from "@/server/mockDb";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const oceanName = searchParams.get("ocean");
  const oceanId = searchParams.get("oceanId");

  let oid = oceanId || undefined;
  if (!oid && oceanName) {
    const oc = getOceans().find(o => o.name.toLowerCase() === oceanName.toLowerCase());
    oid = oc?.id;
  }

  return NextResponse.json({ edna: getEDNA(oid) });
}
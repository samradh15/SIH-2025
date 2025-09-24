import { NextResponse } from "next/server";
import { getOceans, queryOccurrences } from "@/server/mockDb";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const oceanName = searchParams.get("ocean");
  const oceanId = searchParams.get("oceanId") || undefined;
  const speciesId = searchParams.get("speciesId") || undefined;
  const from = searchParams.get("from") || undefined;
  const to = searchParams.get("to") || undefined;

  let oid = oceanId;
  if (!oid && oceanName) {
    const oc = getOceans().find(o => o.name.toLowerCase() === oceanName.toLowerCase());
    oid = oc?.id;
  }

  const data = queryOccurrences({ oceanId: oid, speciesId, from, to });
  return NextResponse.json({ occurrences: data });
}
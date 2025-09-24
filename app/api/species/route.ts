import { NextResponse } from "next/server";
import { getOceans, getSpecies } from "@/server/mockDb";

function resolveOceanId(oceanParam: string | null) {
  if (!oceanParam) return "indian";
  const oc = oceanParam.toLowerCase();
  const oceans = getOceans();

  // direct id match
  const byId = oceans.find((o) => o.id === oc);
  if (byId) return byId.id;

  // exact name match
  const byName = oceans.find((o) => o.name.toLowerCase() === oc);
  if (byName) return byName.id;

  // loose contains first token ("indian", "pacific", etc.)
  const token = oc.split(/\s+/)[0];
  const loose = oceans.find((o) => o.name.toLowerCase().includes(token));
  return loose?.id ?? "indian";
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const oceanParam = searchParams.get("ocean");
  const oceanId = resolveOceanId(oceanParam);
  const species = getSpecies(oceanId).slice(0, 5); // exactly the 5 curated species
  return NextResponse.json({ oceanId, species });
}
import { NextResponse } from "next/server";
import { oceanSummary } from "@/data/mock";
import type { OceanName } from "@/data/schema";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const ocean = (searchParams.get("ocean") || "Indian Ocean") as OceanName;
  return NextResponse.json(oceanSummary(ocean));
}
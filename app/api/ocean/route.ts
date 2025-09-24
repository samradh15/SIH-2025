import { NextResponse } from "next/server";
import { getOceans } from "@/server/mockDb";

export async function GET() {
  return NextResponse.json({ oceans: getOceans() });
}
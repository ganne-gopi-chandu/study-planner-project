import { NextRequest, NextResponse } from "next/server";
import { getPreset } from "@/lib/examPresets";

export async function GET(req: NextRequest, { params }: { params: { key: string } }) {
  const preset = getPreset(params.key);
  if (!preset) return NextResponse.json({ error: "Unknown preset" }, { status: 404 });
  return NextResponse.json({ preset });
}

import { NextRequest, NextResponse, after } from "next/server";
import { recordSponsorView } from "@/lib/data";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  after(async () => {
    await recordSponsorView(id).catch(() => {});
  });
  return NextResponse.json({ success: true });
}

import { NextRequest, NextResponse, after } from "next/server";
import { recordSponsorClick, getSponsorById } from "@/lib/data";

function isSafeHttpUrl(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const sponsor = await getSponsorById(id);

  if (!sponsor || !sponsor.target_url || !isSafeHttpUrl(sponsor.target_url)) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  // Registra o clique via after() sem travar a navegação nem abortar em serverless
  after(async () => {
    await recordSponsorClick(id).catch(err =>
      console.error("Erro ao registrar clique de sponsor:", err)
    );
  });

  return NextResponse.redirect(sponsor.target_url);
}

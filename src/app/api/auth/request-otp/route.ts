import { NextRequest, NextResponse } from "next/server";
import { requestOtp } from "@/lib/repo";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: NextRequest) {
  const { email } = await req.json();
  if (!email || typeof email !== "string" || !EMAIL_REGEX.test(email.trim())) {
    return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
  }
  try {
    const { devCode } = await requestOtp(email.trim().toLowerCase());
    const usingRealEmail = !!process.env.RESEND_API_KEY;
    // Only echo the code back when no real email provider is configured —
    // once Resend is wired in (RESEND_API_KEY set), the code is emailed
    // and must never appear in the API response.
    return NextResponse.json({ ok: true, devCode: usingRealEmail ? undefined : devCode });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 503 });
  }
}

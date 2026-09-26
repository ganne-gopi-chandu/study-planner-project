import { NextRequest, NextResponse } from "next/server";
import { verifyOtp } from "@/lib/repo";
import { setSessionCookie } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const { email, code } = await req.json();
  if (!email || !code) {
    return NextResponse.json({ error: "Email and code are required" }, { status: 400 });
  }
  try {
    const user = await verifyOtp(email.trim().toLowerCase(), code.trim());
    if (!user) {
      return NextResponse.json({ error: "Invalid or expired code" }, { status: 401 });
    }
    setSessionCookie(user.id);
    return NextResponse.json({ user });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 503 });
  }
}

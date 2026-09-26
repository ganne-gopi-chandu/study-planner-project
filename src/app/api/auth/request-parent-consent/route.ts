import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { requestParentConsent } from "@/lib/repo";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!user.parentEmail) {
    return NextResponse.json({ error: "Add a parent's email address first" }, { status: 400 });
  }
  try {
    const result = await requestParentConsent(user.id);
    if (!result) return NextResponse.json({ error: "Could not send consent code" }, { status: 400 });
    const usingRealEmail = !!process.env.RESEND_API_KEY;
    return NextResponse.json({ ok: true, devCode: usingRealEmail ? undefined : result.devCode });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 503 });
  }
}

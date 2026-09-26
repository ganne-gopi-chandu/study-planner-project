/**
 * Email OTP delivery — auth is entirely email-based (no phone/SMS).
 *
 * Local dev (NODE_ENV=development, e.g. `npm run dev` without
 * RESEND_API_KEY set): fixed dev code "123456", no email actually sent —
 * zero setup needed while iterating.
 *
 * Production (NODE_ENV=production — set automatically by `next build` /
 * `next start`, and by Vercel on every deploy including previews): the
 * dev-code fallback is REFUSED. RESEND_API_KEY must be set, or every
 * login/consent request fails loudly with a clear error, rather than
 * silently handing out a shared "123456" code to real students. This is
 * deliberate — it's the difference between a testing app and a security
 * hole, and it should be impossible to launch without noticing.
 */

function randomSixDigitCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export async function sendOtp(email: string, purpose: "login" | "parent_consent" = "login"): Promise<string> {
  const apiKey = process.env.RESEND_API_KEY;

  if (apiKey) {
    return sendViaResend(email, apiKey, purpose);
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "RESEND_API_KEY is not set. Real email delivery is required outside local development — " +
        "see docs/deployment-runbook.md 'Email — Resend' to set it up before this app is used by real students."
    );
  }

  // Dev fallback — local development only, no email provider configured.
  return "123456";
}

async function sendViaResend(
  email: string,
  apiKey: string,
  purpose: "login" | "parent_consent"
): Promise<string> {
  const code = randomSixDigitCode();
  const fromAddress = process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev";

  const subject =
    purpose === "parent_consent"
      ? "Parental consent code for Planner"
      : "Your Planner login code";
  const body =
    purpose === "parent_consent"
      ? `Your child is setting up a study plan and needs your consent.\n\nConsent code: ${code}\n\nThis code expires in 5 minutes. Share it with your child to confirm.`
      : `Your login code is: ${code}\n\nThis code expires in 5 minutes.`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: fromAddress,
      to: email,
      subject,
      text: body,
    }),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    console.error("Resend send failed:", errBody);
    throw new Error(
      "Couldn't send the email. Double-check RESEND_API_KEY and RESEND_FROM_EMAIL are correct, " +
        "and that your sending domain is verified in Resend if you're not using the shared onboarding@resend.dev address."
    );
  }

  // The code is still returned to the caller so requestOtp() can store it
  // for local verification — this build checks the code server-side
  // rather than relying on Resend for verification (Resend just delivers
  // the email; it doesn't have an OTP-verify concept of its own).
  return code;
}

import webpush from "web-push";
import { listPushSubscriptions, deletePushSubscription } from "./repo";

let configured = false;

function ensureConfigured() {
  if (configured) return true;
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const contact = process.env.VAPID_CONTACT_EMAIL || "mailto:admin@example.com";
  if (!publicKey || !privateKey) return false;
  webpush.setVapidDetails(contact, publicKey, privateKey);
  configured = true;
  return true;
}

/**
 * Sends a browser push notification to every device the student has
 * subscribed on. Best-effort and non-blocking by design — a notification
 * failure should never break the underlying study-plan action that
 * triggered it (e.g. marking a task missed still works even if push is
 * unconfigured or a subscription has gone stale).
 */
export async function notifyUser(
  userId: string,
  payload: { title: string; body: string; url?: string }
): Promise<void> {
  if (!ensureConfigured()) return; // VAPID keys not set — silently skip

  const subs = await listPushSubscriptions(userId);
  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          JSON.stringify(payload)
        );
      } catch (err: any) {
        // 404/410 = the subscription is dead (browser data cleared,
        // notifications revoked, etc.) — clean it up rather than retry.
        if (err?.statusCode === 404 || err?.statusCode === 410) {
          await deletePushSubscription(sub.endpoint).catch(() => {});
        } else {
          console.error("Push send failed:", err?.message ?? err);
        }
      }
    })
  );
}

export function isPushConfigured(): boolean {
  return !!(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

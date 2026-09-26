"use client";

import { useEffect, useState } from "react";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

export function NotificationToggle() {
  const [supported, setSupported] = useState(false);
  const [configured, setConfigured] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const hasSupport = "serviceWorker" in navigator && "PushManager" in window;
      setSupported(hasSupport);
      if (!hasSupport) return;

      const res = await fetch("/api/push/vapid-key").then((r) => r.json());
      setConfigured(res.configured);
      if (!res.configured) return;

      try {
        const reg = await navigator.serviceWorker.getRegistration();
        const sub = await reg?.pushManager.getSubscription();
        setSubscribed(!!sub);
      } catch {
        // no existing registration yet — fine, stays unsubscribed
      }
    })();
  }, []);

  async function enable() {
    setError(null);
    setLoading(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setError("Notifications were blocked — you can re-enable them in your browser's site settings.");
        return;
      }

      const reg = await navigator.serviceWorker.register("/sw.js");
      const { publicKey } = await fetch("/api/push/vapid-key").then((r) => r.json());
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
      });

      const json = sub.toJSON();
      await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: json.endpoint, keys: json.keys }),
      });
      setSubscribed(true);
    } catch (err: any) {
      setError("Couldn't enable notifications: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  async function disable() {
    setLoading(true);
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/push/unsubscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        });
        await sub.unsubscribe();
      }
      setSubscribed(false);
    } finally {
      setLoading(false);
    }
  }

  if (!supported) {
    return (
      <p className="text-xs text-inkmuted">
        Notifications aren't supported in this browser.
      </p>
    );
  }
  if (!configured) {
    return (
      <p className="text-xs text-inkmuted">
        Notifications aren't set up yet for this deployment.
      </p>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-ink">Daily reminders</p>
          <p className="text-xs text-inkmuted">Get a nudge for today's tasks and missed sessions.</p>
        </div>
        <button
          onClick={subscribed ? disable : enable}
          disabled={loading}
          className={`rounded-full px-4 py-1.5 text-sm font-medium transition disabled:opacity-50 ${
            subscribed ? "border border-line text-inkmuted hover:border-brand hover:text-brand" : "bg-brand text-white hover:bg-brand/90"
          }`}
        >
          {loading ? "…" : subscribed ? "Turn off" : "Turn on"}
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-feasred">{error}</p>}
    </div>
  );
}

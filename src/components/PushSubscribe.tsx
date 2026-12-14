"use client";
import { useEffect, useState } from "react";

function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

export default function PushSubscribe() {
  const [state, setState] = useState<"loading" | "unsupported" | "disabled" | "ready" | "subscribed" | "denied">("loading");
  const [message, setMessage] = useState("");
  const [publicKey, setPublicKey] = useState("");

  useEffect(() => {
    (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        setState("unsupported");
        return;
      }
      try {
        const res = await fetch("/api/push/key");
        const data = await res.json().catch(() => ({}));
        if (!data.enabled || !data.publicKey) {
          setState("disabled");
          setMessage(data.message || "Push notifications are not configured yet.");
          return;
        }
        setPublicKey(data.publicKey);
        const registration = await navigator.serviceWorker.register("/sw.js");
        const existing = await registration.pushManager.getSubscription();
        setState(existing ? "subscribed" : Notification.permission === "denied" ? "denied" : "ready");
      } catch {
        setState("disabled");
        setMessage("Push notifications could not be set up in this browser.");
      }
    })();
  }, []);

  async function subscribe() {
    setMessage("");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState("denied");
        setMessage("Notification permission was not granted.");
        return;
      }
      const registration = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
      });
      const json = subscription.toJSON();
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: json.endpoint, keys: json.keys }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(data.error || "Could not save the subscription. Please login first.");
        return;
      }
      setState("subscribed");
      setMessage("Push notifications are on for this device.");
    } catch {
      setMessage("Subscribing failed in this browser.");
    }
  }

  async function unsubscribe() {
    try {
      const registration = await navigator.serviceWorker.getRegistration("/sw.js");
      const subscription = await registration?.pushManager.getSubscription();
      if (subscription) {
        await fetch("/api/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        }).catch(() => null);
        await subscription.unsubscribe();
      }
      setState("ready");
      setMessage("Push notifications are off for this device.");
    } catch {
      setMessage("Could not unsubscribe.");
    }
  }

  if (state === "loading") return <p className="text-sm">Checking push notifications...</p>;
  if (state === "unsupported") return <p className="text-sm">This browser does not support push notifications.</p>;
  if (state === "disabled") return <p className="text-sm">{message || "Push notifications are not configured yet."}</p>;
  return (
    <div>
      {state === "subscribed" ? (
        <button className="btn-outline px-3 py-1 text-sm" onClick={unsubscribe}>Turn off push notifications</button>
      ) : (
        <button className="btn px-3 py-1 text-sm" onClick={subscribe} disabled={state === "denied"}>Turn on push notifications</button>
      )}
      {state === "denied" && <p className="mt-2 text-sm">Notifications are blocked in your browser settings for this site.</p>}
      {message && <p className="mt-2 text-sm">{message}</p>}
    </div>
  );
}

// Service worker for web push. The server sends an empty-payload
// "tickle"; we then fetch the latest notification and display it.
self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  event.waitUntil(
    (async () => {
      let title = "New notification";
      let body = "";
      let href = "/notifications";
      try {
        const res = await fetch("/api/notifications/latest", { credentials: "include" });
        if (res.ok) {
          const data = await res.json();
          const n = data.notification || data.latest || data;
          if (n && n.title) {
            title = n.title;
            body = n.body || "";
            href = n.href || href;
          }
        }
      } catch (e) {
        // Offline or endpoint unavailable: show the generic message.
      }
      await self.registration.showNotification(title, {
        body,
        icon: "/icon.svg",
        badge: "/icon.svg",
        data: { href },
      });
    })()
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const href = (event.notification.data && event.notification.data.href) || "/notifications";
  event.waitUntil(
    (async () => {
      const url = new URL(href, self.location.origin).href;
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of windows) {
        if (client.url === url && "focus" in client) return client.focus();
      }
      if (windows.length > 0 && "navigate" in windows[0]) {
        await windows[0].navigate(url).catch(() => null);
        return windows[0].focus();
      }
      return self.clients.openWindow(url);
    })()
  );
});

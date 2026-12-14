"use client";

import { useEffect, useState } from "react";

export default function VersionNotice() {
  const [notice, setNotice] = useState<{
    updateAvailable: boolean;
    latest: string;
    updateGuideUrl: string;
  } | null>(null);

  useEffect(() => {
    fetch("/api/admin/version")
      .then((r) => r.json())
      .then(setNotice)
      .catch(() => null);
  }, []);

  if (!notice?.updateAvailable) return null;
  return (
    <div className="card mt-4 p-4" style={{ borderColor: "var(--color-accent)", borderWidth: 2 }}>
      <p className="font-bold">New version available: {notice.latest}</p>
      <p className="text-sm">
        Update soon for the latest fixes.{" "}
        <a href={notice.updateGuideUrl} target="_blank" rel="noreferrer" className="underline">
          Read the update guide
        </a>
      </p>
    </div>
  );
}

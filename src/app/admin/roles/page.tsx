"use client";

import { useEffect, useState } from "react";

interface Capability {
  key: string;
  label: string;
}

const ROLE_LABELS: Record<string, string> = {
  moderator: "Moderator",
  booth: "Booth staff",
  judge: "Judge",
  participant: "Participant",
};

export default function RolesPage() {
  const [capabilities, setCapabilities] = useState<Capability[]>([]);
  const [roles, setRoles] = useState<string[]>([]);
  const [matrix, setMatrix] = useState<Record<string, Record<string, boolean>>>({});
  const [message, setMessage] = useState("Loading roles...");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/admin/roles")
      .then(async (r) => {
        const data = await r.json().catch(() => ({}));
        if (r.ok) {
          setCapabilities(data.capabilities || []);
          setRoles(data.roles || []);
          setMatrix(data.matrix || {});
          setMessage("");
        } else setMessage(data.error || "Could not load roles.");
      })
      .catch(() => setMessage("Could not load roles."));
  }, []);

  async function save() {
    setBusy(true);
    const res = await fetch("/api/admin/roles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ capabilities: matrix }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) {
      setMatrix(data.matrix || matrix);
      setMessage("Roles saved. Changes apply to the next request each user makes.");
    } else {
      setMessage(data.error || "Save failed.");
    }
  }

  return (
    <div>
      <h1 className="text-3xl font-bold">Roles &amp; Capabilities</h1>
      <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>
        Choose what each role may do. The admin role always has every
        capability and cannot be limited. Assign roles to people from the
        users list.
      </p>
      {message && <p className="mt-3 text-sm font-medium">{message}</p>}

      {capabilities.length > 0 && (
        <>
          <div className="card mt-5 overflow-x-auto p-4">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  <th className="py-2 pr-4">Capability</th>
                  <th className="px-3 py-2">Admin</th>
                  {roles.map((role) => (
                    <th key={role} className="px-3 py-2">
                      {ROLE_LABELS[role] || role}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {capabilities.map((cap) => (
                  <tr key={cap.key} className="border-t" style={{ borderColor: "var(--color-line)" }}>
                    <td className="py-2 pr-4">{cap.label}</td>
                    <td className="px-3 py-2">
                      <input type="checkbox" checked disabled aria-label="Admin always allowed" />
                    </td>
                    {roles.map((role) => (
                      <td key={role} className="px-3 py-2">
                        <input
                          type="checkbox"
                          aria-label={`${ROLE_LABELS[role] || role}: ${cap.label}`}
                          checked={Boolean(matrix[role]?.[cap.key])}
                          onChange={(e) =>
                            setMatrix((m) => ({
                              ...m,
                              [role]: { ...(m[role] || {}), [cap.key]: e.target.checked },
                            }))
                          }
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button className="btn mt-4" disabled={busy} onClick={save}>
            {busy ? "Saving..." : "Save roles"}
          </button>
        </>
      )}
    </div>
  );
}

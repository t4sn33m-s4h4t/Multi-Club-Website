"use client";

import { useEffect, useState } from "react";

interface ModuleDef {
  key: string;
  label: string;
  group: string;
  description: string;
  routes: string[];
  on: boolean;
}

const CORE = [
  ["Accounts & login", "Registration, login, password reset, roles."],
  ["Setup wizard", "First-run club setup."],
  ["Settings & customizer", "Club identity, theme, colors and homepage sections."],
  ["Backup & activity log", "Full backup download and audit trail."],
  ["Media library", "Uploads used across the site."],
];

export default function ModulesPage() {
  const [modules, setModules] = useState<ModuleDef[]>([]);
  const [message, setMessage] = useState("Loading modules...");
  const [busyKey, setBusyKey] = useState("");

  useEffect(() => {
    fetch("/api/admin/modules")
      .then(async (r) => {
        const data = await r.json().catch(() => ({}));
        if (r.ok) {
          setModules(data.modules || []);
          setMessage("");
        } else setMessage(data.error || "Could not load modules.");
      })
      .catch(() => setMessage("Could not load modules."));
  }, []);

  async function toggle(mod: ModuleDef) {
    setBusyKey(mod.key);
    const res = await fetch("/api/admin/modules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: mod.key, on: !mod.on }),
    });
    const data = await res.json().catch(() => ({}));
    setBusyKey("");
    if (res.ok) {
      setModules(data.modules || []);
      setMessage(`${mod.label} ${mod.on ? "deactivated" : "activated"}.`);
    } else {
      setMessage(data.error || "Could not change the module.");
    }
  }

  const groups = [...new Set(modules.map((m) => m.group))];
  const onCount = modules.filter((m) => m.on).length;

  return (
    <div>
      <h1 className="text-3xl font-bold">Modules</h1>
      <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>
        Like plugins: switch a module off and it disappears from the public
        site, menus, homepage and admin panel. Its data is kept, so switching
        it back on restores everything. {modules.length > 0 && `${onCount} of ${modules.length} active.`}
      </p>
      {message && <p className="mt-3 text-sm font-medium">{message}</p>}

      {groups.map((group) => (
        <section key={group} className="mt-8">
          <h2 className="text-xl font-bold">{group}</h2>
          <div className="mt-3 space-y-3">
            {modules
              .filter((m) => m.group === group)
              .map((mod) => (
                <div key={mod.key} className="card flex flex-wrap items-center gap-3 p-4">
                  <div className="min-w-56 flex-1">
                    <p className="font-bold">
                      {mod.label}{" "}
                      <span
                        className="ml-1 rounded px-2 py-0.5 text-xs text-white"
                        style={{ background: mod.on ? "#16a34a" : "#94a3b8" }}
                      >
                        {mod.on ? "Active" : "Inactive"}
                      </span>
                    </p>
                    <p className="text-sm" style={{ color: "var(--color-muted)" }}>
                      {mod.description}
                      {mod.routes.length > 0 && ` Routes: ${mod.routes.join(", ")}`}
                    </p>
                  </div>
                  <button
                    className={mod.on ? "btn-outline" : "btn"}
                    disabled={busyKey === mod.key}
                    onClick={() => toggle(mod)}
                  >
                    {busyKey === mod.key ? "Saving..." : mod.on ? "Deactivate" : "Activate"}
                  </button>
                </div>
              ))}
          </div>
        </section>
      ))}

      <section className="mt-8">
        <h2 className="text-xl font-bold">Core systems (always on)</h2>
        <div className="mt-3 space-y-3">
          {CORE.map(([label, description]) => (
            <div key={label} className="card flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-56 flex-1">
                <p className="font-bold">
                  {label}{" "}
                  <span className="ml-1 rounded bg-slate-700 px-2 py-0.5 text-xs text-white">
                    Core
                  </span>
                </p>
                <p className="text-sm" style={{ color: "var(--color-muted)" }}>
                  {description}
                </p>
              </div>
              <span className="text-sm font-semibold" style={{ color: "var(--color-muted)" }}>
                Always on
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

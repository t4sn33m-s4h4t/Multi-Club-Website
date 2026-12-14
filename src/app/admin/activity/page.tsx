import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata = { title: "Activity Log" };

export default async function ActivityPage() {
  const logs = await db.activityLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return (
    <div>
      <h1 className="text-3xl font-bold">Activity Log</h1>
      <div className="card mt-5 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b" style={{ borderColor: "var(--color-line)" }}>
              <th className="p-3">Who</th><th className="p-3">Action</th>
              <th className="p-3">Detail</th><th className="p-3">When</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id} className="border-b last:border-0" style={{ borderColor: "var(--color-line)" }}>
                <td className="p-3 font-medium">{log.actorName}</td>
                <td className="p-3">{log.action}</td>
                <td className="p-3">{log.detail}</td>
                <td className="p-3">{log.createdAt.toLocaleString()}</td>
              </tr>
            ))}
            {logs.length === 0 && <tr><td className="p-3" colSpan={4}>No activity yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

import { db } from "@/lib/db";

export async function GET() {
  const ambassadors = await db.ambassador.findMany({
    where: { status: "approved" },
    select: { id: true, name: true, institution: true },
    orderBy: { name: "asc" },
  });
  return Response.json({ ambassadors });
}

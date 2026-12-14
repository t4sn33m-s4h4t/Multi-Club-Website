import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import EventDetailView from "@/app/events/EventDetailView";
export const dynamic = "force-dynamic";
export default async function EditionPage({ params }: { params: Promise<{ id: string }> }) {
  await requireFeature("editions");
  const { id } = await params;
  const edition = await db.event.findUnique({ where: { id }, select: { isEdition: true, published: true } });
  if (!edition || !edition.isEdition || !edition.published) notFound();
  return <EventDetailView id={id} />;
}

import { requireFeature } from "@/lib/features";
import EventDetailView from "../EventDetailView";
export const dynamic = "force-dynamic";
export default async function EventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireFeature("events");
  const { id } = await params;
  return <EventDetailView id={id} />;
}

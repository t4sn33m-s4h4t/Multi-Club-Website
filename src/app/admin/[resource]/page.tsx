import { notFound } from "next/navigation";
import { getResource } from "@/lib/resources";
import ResourceManager from "@/components/ResourceManager";
import { requireFeature } from "@/lib/features";

export const dynamic = "force-dynamic";

export default async function AdminResourcePage({
  params,
}: {
  params: Promise<{ resource: string }>;
}) {
  const { resource: slug } = await params;
  const resource = getResource(slug);
  if (!resource) notFound();
  if (resource.feature) await requireFeature(resource.feature);
  return <ResourceManager resource={resource} />;
}

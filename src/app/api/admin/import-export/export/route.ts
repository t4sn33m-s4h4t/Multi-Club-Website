import { db } from "@/lib/db";
import { getSettings, publicSettings } from "@/lib/settings";
import { requireCapability } from "@/lib/cms-guard";

/**
 * GET /api/admin/import-export/export
 * Downloads site content as JSON: pages, posts, categories, notices,
 * events, segments, gallery, FAQ, sponsors, committee, menu,
 * widgets, achievements, documents, magazine, opportunities, forms
 * and polls. No users, registrations, payments or secrets.
 * Capability: manage_settings.
 */
export async function GET() {
  const { session, response } = await requireCapability("manage_settings");
  if (!session) return response;

  const [
    settings, pages, blogCategories, blogPosts, notices, events, segments,
    galleryAlbums, galleryImages, faq, sponsors, committeeMembers, committees,
    menuItems, widgets, achievements, documents, magazineIssues,
    magazineArticles, opportunities, customForms, polls, pollOptions,
  ] = await Promise.all([
    getSettings(),
    db.page.findMany(),
    db.blogCategory.findMany(),
    db.blogPost.findMany(),
    db.notice.findMany(),
    db.event.findMany(),
    db.segment.findMany(),
    db.galleryAlbum.findMany(),
    db.galleryImage.findMany(),
    db.faq.findMany(),
    db.sponsor.findMany(),
    db.committeeMember.findMany(),
    db.committee.findMany(),
    db.menuItem.findMany(),
    db.widget.findMany(),
    db.achievement.findMany(),
    db.documentResource.findMany(),
    db.magazineIssue.findMany(),
    db.magazineArticle.findMany(),
    db.opportunity.findMany(),
    db.customForm.findMany(),
    db.poll.findMany(),
    db.pollOption.findMany(),
  ]);

  const payload = {
    format: "multi-club-website-content",
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: publicSettings(settings),
    content: {
      pages, blogCategories, blogPosts, notices, events, segments,
      galleryAlbums, galleryImages, faq, sponsors, committeeMembers,
      committees, menuItems, widgets, achievements, documents,
      magazineIssues, magazineArticles, opportunities, customForms,
      polls, pollOptions,
    },
  };

  return new Response(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="club-content-export.json"`,
    },
  });
}

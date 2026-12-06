/**
 * Seed (DATABASE_DESIGN §5) — fills nko-dev like a system already in use. Run: npm run seed
 *
 *  Reference data   permissions, 13 regions, 28 majors (1 inactive), 6 service packages, Storage buckets
 *  Dossier config   24 statuses, 15 document types + requirement matrix, flag/withdraw email templates (only when empty)
 *  Accounts         3 demo accounts (SEED_* env) + 5 staff admins + ~150 demo students (@demo.nko.vn)
 *  Schools          ~74 schools ("[Mẫu]" names — sample numbers), programs, scholarships, galleries;
 *                   6 featured, a few DRAFT / ARCHIVED
 *  Cẩm nang       4 post types; demo: ~20 posts (6 stages, all workflow states), bylines, status guide posts, reads
 *  Demo activity    favourites, ~450 leads (web + typed in, assignee, contact log), dossiers for converted leads,
 *                   audit trail, 90 days of analytics
 *
 * Idempotent: reference data and schools are upserted; demo activity rows carry a marker (ids "5eed…",
 * audit IP 203.0.113.x) and are replaced on each run. Data created in the CMS/website is never touched.
 * Options (env): SEED_DEMO_DATA=false (base set for e2e/CI: 14 schools + 3 demo accounts, no activity), SEED_STUDENT_COUNT, SEED_LEAD_COUNT, SEED_ANALYTICS_DAYS.
 */
import { log, prisma, WITH_DEMO_ACTIVITY } from './seed/lib/context';
import { seedCatalog, seedPackages, seedPermissions, seedStorage } from './seed/steps/reference';
import { seedAccounts } from './seed/steps/accounts';
import { seedSchools } from './seed/steps/schools';
import { loadRefs, seedAuditTrail, seedFavorites, seedLeads } from './seed/steps/activity';
import { seedAnalytics } from './seed/steps/analytics';
import { seedDossierConfig, seedDossierStorage } from './seed/steps/dossier-config';
import { seedDossiers } from './seed/steps/dossiers';
import { seedPostCategories, seedPosts } from './seed/steps/posts';

async function main() {
  const started = Date.now();
  await seedPermissions();
  await seedCatalog();
  await seedPackages();
  await seedStorage();
  await seedDossierStorage();
  await seedDossierConfig();
  await seedPostCategories();
  const accounts = await seedAccounts();
  await seedSchools({ superAdminId: accounts.superAdmin?.id ?? null, editorIds: accounts.contentEditors.map((u) => u.id) });

  if (WITH_DEMO_ACTIVITY) {
    const { schools, packages } = await loadRefs();
    await seedFavorites(accounts, schools);
    const leadAudits = await seedLeads(accounts, schools, packages);
    await seedDossiers(accounts, schools);
    await seedAuditTrail(accounts, leadAudits);
    await seedAnalytics(schools);
    await seedPosts(accounts, schools);
  }
  log(`Seed done in ${Math.round((Date.now() - started) / 1000)}s.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

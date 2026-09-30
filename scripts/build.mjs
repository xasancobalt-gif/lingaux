import { execSync } from "node:child_process";

function run(command) {
  console.log(`[build] ${command}`);
  execSync(command, { stdio: "inherit" });
}

run("npx prisma generate");

// Never mutate the shared database from a Vercel Preview deployment.
// Production deploys apply committed migrations before Next.js builds.
// Local developers can opt in with RUN_DB_MIGRATIONS=true.
//
// Migrations are NON-FATAL: a failed migration (e.g. P3005 on a DB that was
// never baselined with Prisma Migrate) logs loudly but must never block the
// deploy — the app ships and the migration gets resolved out-of-band.
if (process.env.VERCEL_ENV === "production" || process.env.RUN_DB_MIGRATIONS === "true") {
  try {
    run("npx prisma migrate deploy");
  } catch (e) {
    console.error("[build] prisma migrate deploy FAILED — continuing with the build.");
    console.error("[build] Resolve the migration out-of-band (prisma migrate resolve) and redeploy.");
  }
} else {
  console.log("[build] skipping prisma migrate deploy outside production");
}

run("npx next build");

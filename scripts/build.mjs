import { execSync } from "node:child_process";

function run(command) {
  console.log(`[build] ${command}`);
  execSync(command, { stdio: "inherit" });
}

run("npx prisma generate");

// Never mutate the shared database from a Vercel Preview deployment.
// Production deploys apply committed migrations before Next.js builds.
// Local developers can opt in with RUN_DB_MIGRATIONS=true.
if (process.env.VERCEL_ENV === "production" || process.env.RUN_DB_MIGRATIONS === "true") {
  run("npx prisma migrate deploy");
} else {
  console.log("[build] skipping prisma migrate deploy outside production");
}

run("npx next build");

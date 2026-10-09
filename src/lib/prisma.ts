import { PrismaClient } from "@prisma/client";

// One PrismaClient per warm serverless process. Creating a new client on every
// prisma.user / prisma.$transaction property access exhausts DB connections.
const globalForPrisma=globalThis as unknown as {__lingauxPrisma?:PrismaClient};
function getPrisma():PrismaClient {
  if(!globalForPrisma.__lingauxPrisma){
    globalForPrisma.__lingauxPrisma=new PrismaClient({
      log:process.env.NODE_ENV==="development"?["error","warn"]:["error"],
    });
  }
  return globalForPrisma.__lingauxPrisma;
}
// Lazy construction keeps Next.js build-time imports from opening a connection.
// Property forwarding binds top-level Prisma methods to their actual instance.
export const prisma=new Proxy({} as PrismaClient,{
  get(_target,prop:string|symbol){
    const client=getPrisma() as unknown as Record<string|symbol,unknown>;
    const value=client[prop];
    return typeof value==="function"?(value as (...args:unknown[])=>unknown).bind(client):value;
  },
}) as PrismaClient;
export default prisma;

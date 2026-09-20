// LINGAUX — standalone Games page.
import { Suspense } from "react";
import Games from "@/components/games/Games";

export const metadata = {
  title: "Games · LINGAUX",
  description: "Word games that level up your LINGAUX vocabulary.",
};

export const dynamic = "force-dynamic";

export default function GamesPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-mesh text-white grid place-items-center">
        <div className="animate-pulse text-white/40">Loading games…</div>
      </div>
    }>
      <Games />
    </Suspense>
  );
}
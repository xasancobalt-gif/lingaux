import Link from "next/link";

export const metadata = { title: "Terms of Service — LINGAUX" };

export default function Terms(){
  return (
    <div className="min-h-screen bg-mesh text-white">
      <main className="max-w-[800px] mx-auto px-4 md:px-6 py-10">
        <Link href="/" className="text-xs text-white/60 hover:text-white">← Back to LINGAUX</Link>
        <h1 className="mt-3 font-serif text-3xl font-bold">Terms of Service</h1>
        <p className="mt-1 text-xs text-white/40">Last updated: September 2026</p>
        <div className="mt-6 space-y-5 text-sm text-white/70 leading-relaxed">
          <section>
            <h2 className="text-white font-bold">1. The service</h2>
            <p className="mt-2">LINGAUX is a communication-practice app: record practice videos, get AI feedback, follow drills, use tiered Academy content, and participate in the standard Community. Recording practice remains available across plans; AI scans, peer practice, coaching depth, history, games, and Academy access vary by tier.</p>
          </section>
          <section>
            <h2 className="text-white font-bold">2. Your account</h2>
            <p className="mt-2">You must provide a valid email and keep your password (and 2FA, if enabled) secure. One account per person. You are responsible for activity under your account.</p>
          </section>
          <section>
            <h2 className="text-white font-bold">3. Acceptable use</h2>
            <p className="mt-2">No harassment, hate, sexual or vulgar content, spam, scraping, reverse-engineering, or attempts to bypass paywalls, locks, or access controls. Community posts are moderated; violations can lead to removal or account termination.</p>
          </section>
          <section>
            <h2 className="text-white font-bold">4. Subscriptions & billing</h2>
            <p className="mt-2">Plus, Pro, and Pro Max are available with monthly or annual billing. Pro Lifetime is a one-time purchase for permanent Pro-level software access under stated fair-use limits. Recurring subscriptions renew as described at checkout until cancelled and remain active through the paid period. Human coaching, separately sold products, premium events, and unusually expensive future third-party or AI services are not automatically included in Lifetime. For billing help, email lingauxofficial@gmail.com from your account email with your transaction ID.</p>
          </section>
          <section>
            <h2 className="text-white font-bold">5. Coins</h2>
            <p className="mt-2">Referral coins are credited in milestones: 20 after email verification, 20 after the referred user’s first valid recording, and 40 after their first paid upgrade. Coins are platform-only credits with no cash value and cannot be withdrawn, transferred, or sold. Subscription checkout may limit how much of a purchase can be covered by coins. Referral abuse can result in forfeiture.</p>
          </section>
          <section>
            <h2 className="text-white font-bold">6. Your content</h2>
            <p className="mt-2">You own your recordings. By uploading, you grant LINGAUX a license to host, transcribe, and analyze them solely to provide the service. Do not upload content you do not have rights to.</p>
          </section>
          <section>
            <h2 className="text-white font-bold">7. AI feedback disclaimer</h2>
            <p className="mt-2">AI scores and drills are practice aids, not professional advice. Results vary with effort; we make no guarantee of specific outcomes.</p>
          </section>
          <section>
            <h2 className="text-white font-bold">8. Termination & changes</h2>
            <p className="mt-2">We may suspend accounts that violate these terms. We may update the service or terms; material changes will be announced in-app. Continued use after changes means acceptance.</p>
          </section>
          <section>
            <h2 className="text-white font-bold">9. Contact</h2>
            <p className="mt-2">lingauxofficial@gmail.com</p>
          </section>
        </div>
      </main>
    </div>
  );
}

import Link from "next/link";

export const metadata = { title: "No-Refund & Cancellation Policy — LINGAUX" };

export default function Refund(){
  return (
    <div className="min-h-screen bg-mesh text-white">
      <main className="max-w-[800px] mx-auto px-4 md:px-6 py-10">
        <Link href="/" className="text-xs text-white/60 hover:text-white">← Back to LINGAUX</Link>
        <h1 className="mt-3 font-serif text-3xl font-bold">No-Refund & Cancellation Policy</h1>
        <p className="mt-1 text-xs text-white/40">Last updated: October 2026</p>
        <div className="mt-6 space-y-5 text-sm text-white/70 leading-relaxed">
          <section>
            <h2 className="text-white font-bold">1. Digital service</h2>
            <p className="mt-2">LINGAUX provides digital subscription access to communication-practice tools, AI analysis, training experiences, courses, and related online services. No physical goods are shipped.</p>
          </section>
          <section>
            <h2 className="text-white font-bold">2. No change-of-mind refunds</h2>
            <p className="mt-2">All purchases are final once paid access is provided. We do not offer refunds, partial refunds, credits, or exchanges because you changed your mind, did not use the service, or no longer wish to continue during a paid billing period.</p>
          </section>
          <section>
            <h2 className="text-white font-bold">3. Limited exceptions</h2>
            <p className="mt-2">Nothing in this policy limits rights that cannot legally be excluded. We may also correct verified duplicate or incorrect charges, or provide an appropriate remedy where paid service was materially not delivered as promised.</p>
          </section>
          <section>
            <h2 className="text-white font-bold">4. Cancelling future renewal</h2>
            <p className="mt-2">If your plan renews automatically, you may cancel the future renewal at any time before the next billing date through the available account or payment-provider controls, or by contacting the administrator. Cancellation stops future charges but does not refund the current paid period. Your paid access continues until that period ends.</p>
          </section>
          <section>
            <h2 className="text-white font-bold">5. Lifetime and one-time purchases</h2>
            <p className="mt-2">Lifetime plans and other one-time digital purchases do not renew automatically and therefore have no recurring subscription to cancel. These purchases are non-refundable except where applicable law requires otherwise or a verified billing/service-delivery issue applies.</p>
          </section>
          <section>
            <h2 className="text-white font-bold">6. Billing issues</h2>
            <p className="mt-2">For a duplicate charge, incorrect amount, or material service-delivery problem, email <a href="mailto:xasancobalt@gmail.com" className="text-white hover:underline">xasancobalt@gmail.com</a> from your account email and include the transaction ID and relevant details.</p>
          </section>
          <section>
            <h2 className="text-white font-bold">7. Administrator contact</h2>
            <p className="mt-2"><a href="mailto:xasancobalt@gmail.com" className="text-white hover:underline">xasancobalt@gmail.com</a></p>
          </section>
        </div>
      </main>
    </div>
  );
}

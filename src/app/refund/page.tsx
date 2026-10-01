import Link from "next/link";

export const metadata = { title: "Refund & Cancellation Policy — LINGAUX" };

export default function Refund(){
  return (
    <div className="min-h-screen bg-mesh text-white">
      <main className="max-w-[800px] mx-auto px-4 md:px-6 py-10">
        <Link href="/" className="text-xs text-white/60 hover:text-white">← Back to LINGAUX</Link>
        <h1 className="mt-3 font-serif text-3xl font-bold">Refund & Cancellation Policy</h1>
        <p className="mt-1 text-xs text-white/40">Last updated: October 2026</p>
        <div className="mt-6 space-y-5 text-sm text-white/70 leading-relaxed">
          <section>
            <h2 className="text-white font-bold">1. Digital product</h2>
            <p className="mt-2">LINGAUX is a digital subscription (software access to practice tools, AI scans, and courses). No physical goods are shipped.</p>
          </section>
          <section>
            <h2 className="text-white font-bold">2. 7-day money-back — first purchase</h2>
            <p className="mt-2">Your <b className="text-white">first</b> purchase of each paid plan is covered by a 7-day money-back guarantee from the payment date. If LINGAUX isn't for you, email us within 7 days and we refund the plan amount.</p>
          </section>
          <section>
            <h2 className="text-white font-bold">3. After 7 days</h2>
            <p className="mt-2">Refunds beyond 7 days are considered case-by-case: service outages, accidental double charges, or technical faults are refunded in full. General change-of-mind after 7 days is not refunded.</p>
          </section>
          <section>
            <h2 className="text-white font-bold">4. Cancellation & renewal</h2>
            <p className="mt-2">Monthly and annual plans renew automatically until cancelled. Cancel anytime — email lingauxofficial@gmail.com from your account email, or stop renewal from your payment provider. Cancelling keeps your plan active until the end of the paid period, then it returns to Free. No partial-period refunds on renewal cancellations.</p>
          </section>
          <section>
            <h2 className="text-white font-bold">5. How refunds are paid</h2>
            <ul className="mt-2 list-disc list-inside space-y-1">
              <li>UPI / cards / netbanking (Cashfree, Razorpay, Paytm): refunded to the original payment method within 7 business days.</li>
              <li>PayPal: refunded via PayPal to the original method.</li>
              <li>Bank transfer: refunded to the source account after verification.</li>
              <li>Plans bought with coins: re-credited as coins (unused portion) rather than cash.</li>
            </ul>
          </section>
          <section>
            <h2 className="text-white font-bold">6. How to request</h2>
            <p className="mt-2">Email lingauxofficial@gmail.com from your account email with your transaction ID (shown on your success screen and receipt). We confirm within 48 hours.</p>
          </section>
          <section>
            <h2 className="text-white font-bold">7. Abuse</h2>
            <p className="mt-2">Repeat purchase–refund cycles or refund abuse may be refused and accounts restricted, at our discretion.</p>
          </section>
          <section>
            <h2 className="text-white font-bold">8. Contact</h2>
            <p className="mt-2">lingauxofficial@gmail.com</p>
          </section>
        </div>
      </main>
    </div>
  );
}

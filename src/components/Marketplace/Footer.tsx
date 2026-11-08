export function Footer() {
  return (
    <footer className="border-t border-amber-300/10 py-8">
      <div className="container mx-auto flex flex-col items-center justify-between gap-4 px-4 text-sm text-amber-200/50 sm:flex-row">
        <span>© {new Date().getFullYear()} LINGAUX. All rights reserved.</span>
        <div className="flex gap-4">
          <a href="/privacy" className="transition hover:text-amber-200">Privacy</a>
          <a href="/terms" className="transition hover:text-amber-200">Terms</a>
          <a href="/refund" className="transition hover:text-amber-200">Refunds</a>
          <a href="/refund" className="transition hover:text-amber-200">Contact</a>
        </div>
      </div>
    </footer>
  );
}
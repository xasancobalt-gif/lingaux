export function Footer() {
  return (
    <footer className="border-t border-[#8B5CF6]/15 py-8">
      <div className="container mx-auto flex flex-col items-center justify-between gap-4 px-4 text-sm text-[#E9C766]/50 sm:flex-row">
        <span>© {new Date().getFullYear()} LINGAUX. All rights reserved.</span>
        <div className="flex gap-4">
          <a href="/privacy" className="transition hover:text-[#E9C766]">Privacy</a>
          <a href="/terms" className="transition hover:text-[#E9C766]">Terms</a>
          <a href="/refund" className="transition hover:text-[#E9C766]">Refunds</a>
          <a href="/refund" className="transition hover:text-[#E9C766]">Contact</a>
        </div>
      </div>
    </footer>
  );
}
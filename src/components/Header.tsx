import { Menu, Plus, X } from 'lucide-react';
import { useState } from 'react';

interface HeaderProps {
  journalTitle: string;
  onAddMemory: () => void;
  onOpenMapView: () => void;
}

const NAV_LINKS = [
  { href: '#ana-sayfa', label: 'Ana Sayfa' },
  { href: '#ani-defteri', label: 'Anı Defteri' },
  { href: '#zaman-kapsulu', label: 'Zaman Kapsülü' },
  { href: '#ortak-liste', label: 'Ortak Liste' },
  { href: '#bize-ozel', label: 'Bize Özel' },
];

export function Header({ journalTitle, onAddMemory, onOpenMapView }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 bg-[#09090B]/90 backdrop-blur-md border-b border-zinc-800">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#ana-sayfa"
          className="font-serif text-2xl font-semibold tracking-tight text-[#F5F2EB] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E11D48]"
        >
          {journalTitle}
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Ana gezinme"
          className="hidden lg:flex items-center gap-5 text-sm font-medium text-zinc-400"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="py-2 hover:text-[#F5F2EB] underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E11D48]"
            >
              {link.label}
            </a>
          ))}
          <button
            type="button"
            onClick={onOpenMapView}
            className="py-2 text-[#E2BF6B] hover:text-[#F5F2EB] underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E11D48]"
          >
            Harita Görünümü
          </button>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onAddMemory}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-lg bg-[#9F1239] text-white text-sm font-medium hover:bg-[#BE123C] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48]"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Yeni Anı Ekle</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Menüyü kapat' : 'Menüyü aç'}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-zinc-800 bg-[#141316] text-zinc-200 hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobil gezinme"
          className="lg:hidden border-t border-zinc-800 bg-[#0D0C0E] px-4 py-3 flex flex-col gap-1"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setMobileMenuOpen(false)}
              className="py-2.5 px-2 text-sm font-medium text-zinc-300 hover:text-[#F5F2EB] hover:bg-zinc-900 rounded-md whitespace-nowrap"
            >
              {link.label}
            </a>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenMapView();
            }}
            className="text-left py-2.5 px-2 text-sm font-medium text-[#E2BF6B] hover:text-[#F5F2EB] hover:bg-zinc-900 rounded-md whitespace-nowrap cursor-pointer"
          >
            Harita Görünümü
          </button>
        </nav>
      )}
    </header>
  );
}

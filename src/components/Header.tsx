import {Check, HeartHandshake, Lock, Menu, Plus, Share2, X, ArrowLeft } from 'lucide-react';
import type { MemberRole } from '../hooks/useRoleGate';
import { useState } from 'react';

interface HeaderProps {
  sectionRole?: MemberRole | null;
  onRequestRoleGate?: () => void;
  journalTitle: string;
  shareUrl: string;
  canEdit: boolean;
  onAddMemory: () => void;
  onOpenMapView: () => void;
  onOpenWedding: () => void;
  onOpenSpecialVault: () => void;
}

const NAV_LINKS = [
  { href: '#ana-sayfa', label: 'Ana Sayfa' },
  { href: '#ani-defteri', label: 'Anı Defteri' },
  { href: '#zaman-kapsulu', label: 'Mektuplar' },
  { href: '#ortak-liste', label: 'Ortak Liste' },
  { href: '#bize-ozel', label: 'Bize Özel' },
  { href: '#oneri-notu', label: 'Öneri Notu' },
];

export function Header({
  
  sectionRole,
  onRequestRoleGate,journalTitle,
  shareUrl,
  canEdit,
  onAddMemory,
  onOpenMapView,
  onOpenWedding,
  onOpenSpecialVault,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  async function handleShareClick() {
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: journalTitle,
          text: `${journalTitle} — Ortak Anı Defteri`,
          url: shareUrl,
        });
        return;
      }
    } catch {
      // User dismissed native share sheet or unsupported; fall back to clipboard
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2500);
    } catch {
      // Ignore clipboard restrictions
    }
  }

  return (
    <header className="sticky top-0 z-30 bg-[#09090B]/90 backdrop-blur-md border-b border-zinc-800">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Brand */}
        
      <button
        type="button"
        onClick={() => {
          if (window.history.length > 1) {
            window.history.back();
          } else {
            window.location.hash = '#ana-sayfa';
          }
        }}
        aria-label="Geri dön"
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-700/80 bg-zinc-900/70 text-zinc-200 hover:text-white hover:border-zinc-500 transition text-xs font-medium shrink-0"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Geri</span>
      </button>
          <a
          href="#ana-sayfa"
          className="font-serif text-xl sm:text-2xl font-semibold tracking-tight text-[#F5F2EB] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E11D48]"
        >
          <span>{journalTitle}</span>
          <span className="ml-2 text-xs sm:text-sm font-normal text-zinc-400">
            Since 10.01.2020
          </span>
        </a>

        {/* Zone 2: Single-line navigation links */}
        <nav
          aria-label="Ana gezinme"
          className="hidden xl:flex items-center gap-4 text-xs sm:text-sm font-medium text-zinc-400"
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
            className="py-2 text-[#E2BF6B] hover:text-[#F5F2EB] underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Harita
          </button>
          <button
            type="button"
            onClick={onOpenWedding}
            className="inline-flex items-center gap-1 py-2 text-zinc-300 hover:text-[#F5F2EB] underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <HeartHandshake className="w-3.5 h-3.5 text-[#E2BF6B]" aria-hidden="true" />
            <span>Evlilik</span>
          </button>
          <button
            type="button"
            onClick={onOpenSpecialVault}
            className="inline-flex items-center gap-1 py-2 text-zinc-300 hover:text-[#E2BF6B] underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5 text-[#E2BF6B]" aria-hidden="true" />
            <span>Özel Bölüm</span>
          </button>
        </nav>

        {/* Zone 3: Top-right Share Link + Owner Add Memory */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => void handleShareClick()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg border border-zinc-700 bg-[#141316] text-zinc-200 text-xs sm:text-sm font-medium hover:bg-zinc-800 hover:text-[#F5F2EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2BF6B]"
          >
            {copiedShare ? (
              <>
                <Check className="w-4 h-4 text-[#E2BF6B] shrink-0" aria-hidden="true" />
                <span>Link Kopyalandı</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4 text-[#E2BF6B] shrink-0" aria-hidden="true" />
                <span>Paylaş</span>
              </>
            )}
          </button>
            {onRequestRoleGate && (
              <button
                type="button"
                onClick={onRequestRoleGate}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E2BF6B]/55 bg-[#1b1922] px-3 py-1 text-xs font-medium text-[#F5F2EB] transition hover:border-[#E2BF6B]"
              >
                <span>{sectionRole ? `Rol: ${sectionRole}` : 'Prens ve Prenses'}</span>
              </button>
            )}

          {canEdit && (
            <button
              type="button"
              onClick={onAddMemory}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 min-h-[40px] rounded-lg bg-[#9F1239] text-white text-xs sm:text-sm font-medium hover:bg-[#BE123C] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48]"
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Yeni Anı Ekle</span>
              <span className="sm:hidden">Ekle</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Menüyü kapat' : 'Menüyü aç'}
            aria-expanded={mobileMenuOpen}
            className="xl:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-zinc-800 bg-[#141316] text-zinc-200 hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobil gezinme"
          className="xl:hidden border-t border-zinc-800 bg-[#0D0C0E] px-4 py-3 flex flex-col gap-1"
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
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenWedding();
            }}
            className="text-left py-2.5 px-2 text-sm font-medium text-zinc-200 hover:text-[#F5F2EB] hover:bg-zinc-900 rounded-md whitespace-nowrap cursor-pointer flex items-center gap-2"
          >
            <HeartHandshake className="w-4 h-4 text-[#E2BF6B]" aria-hidden="true" />
            <span>Evlilik</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenSpecialVault();
            }}
            className="text-left py-2.5 px-2 text-sm font-medium text-[#E2BF6B] hover:text-[#F5F2EB] hover:bg-zinc-900 rounded-md whitespace-nowrap cursor-pointer flex items-center gap-2"
          >
            <Lock className="w-4 h-4" aria-hidden="true" />
            <span>Özel Bölüm</span>
          </button>
        </nav>
      )}
    </header>
  );
}

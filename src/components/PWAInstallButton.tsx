import { CheckCircle2, Download, Share, Smartphone, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'hero' | 'settings';
}

export function PWAInstallButton({ variant = 'hero' }: PWAInstallButtonProps) {
  const { canNativePrompt, isInstalled, isIOS, isDesktop, promptInstall } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  async function handleClick() {
    if (canNativePrompt) {
      const result = await promptInstall();
      if (result !== 'accepted') {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  }

  if (isInstalled) {
    if (variant === 'settings') {
      return (
        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-zinc-800 bg-[#0A090B] text-xs text-[#E2BF6B]">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Bu cihaza uygulama olarak kurulu</span>
        </div>
      );
    }
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className={
          variant === 'hero'
            ? 'inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-lg border border-zinc-700 bg-[#141316] text-zinc-200 text-sm font-medium hover:bg-zinc-800 hover:text-[#F5F2EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer'
            : 'inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-lg border border-zinc-700 bg-[#1A181D] text-xs font-medium text-[#F5F2EB] hover:bg-zinc-800 transition-colors whitespace-nowrap cursor-pointer'
        }
      >
        <Smartphone className="w-4 h-4 shrink-0 text-[#E2BF6B]" aria-hidden="true" />
        <span>{isDesktop ? 'Masaüstüne Kur' : 'Telefona Kur'}</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#121113] border border-zinc-800 p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-wider text-[#E2BF6B] font-medium">
                  {isDesktop ? 'Masaüstüne Ekle' : 'Ana Ekrana Ekle'}
                </p>
                <h3 id="pwa-guide-title" className="font-serif text-2xl font-semibold text-[#F5F2EB] mt-1">
                  {isDesktop ? 'Bilgisayarına Uygulama Olarak Kur' : 'Telefonuna Uygulama Olarak Kur'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Kapat"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-zinc-800 bg-[#1A181D] text-zinc-300 hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-sm text-zinc-300 leading-relaxed">
              {isIOS ? (
                <div className="rounded-xl border border-zinc-800 bg-[#0A090B] p-4 space-y-2.5">
                  <p className="text-xs font-medium text-[#E2BF6B] uppercase tracking-wider">
                    iPhone (Safari) Adımları
                  </p>
                  <p className="flex items-start gap-2.5">
                    <Share className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>1. Safari alt menüsündeki Paylaş simgesine dokun.</span>
                  </p>
                  <p className="flex items-start gap-2.5">
                    <Download className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>2. Listeden “Ana Ekrana Ekle” seçeneğini seç ve “Ekle”ye bas.</span>
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-zinc-800 bg-[#0A090B] p-4 space-y-2.5">
                  <p className="text-xs font-medium text-[#E2BF6B] uppercase tracking-wider">
                    {isDesktop ? 'Windows (Chrome/Edge) Adımları' : 'Android (Chrome) Adımları'}
                  </p>
                  {isDesktop ? (
                    <>
                      <p>
                        1. Tarayıcının sağındaki Yükle simgesini veya adres çubuğundaki uygulama simgesini seç.
                      </p>
                      <p>
                        2. Açılan onayda “Yükle”ye bas. Uygulama masaüstüne simge olarak eklenir.
                      </p>
                    </>
                  ) : (
                    <>
                      <p>
                        1. Tarayıcının sağ üst menüsünü (<span className="font-mono">⋮</span>) aç.
                      </p>
                      <p>
                        2. “Uygulamayı yükle” veya “Ana ekrana ekle” seçeneğine dokun.
                      </p>
                    </>
                  )}
                  <p className="text-xs text-zinc-400">
                    Not: Eğer sayfayı iframe içinde görüntülüyorsan önce yeni sekmede açarak tek dokunuşla kurabilirsin.
                  </p>
                </div>
              )}

              <p className="text-xs text-zinc-400">
                Kurulumdan sonra uygulama ayrı bir pencere açılır ve masaüstünde kendi simgesiyle bulunur.
              </p>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-5 py-2.5 min-h-[40px] rounded-lg bg-[#9F1239] text-white text-sm font-medium hover:bg-[#BE123C] cursor-pointer"
              >
                Anladım
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

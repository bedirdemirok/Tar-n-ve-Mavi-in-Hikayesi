import { Delete, HelpCircle, Lock, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { CoupleProfile } from '../types';
import { sha256Hex } from '../utils/hash';

interface PinLockScreenProps {
  profile: CoupleProfile;
  onUnlock: () => void;
  onClose?: () => void;
}

export function PinLockScreen({ profile, onUnlock, onClose }: PinLockScreenProps) {
  const expectedPlain = profile.pinCode && profile.pinCode.length >= 4 ? profile.pinCode : '';
  const expectedHash =
    profile.pinHash && profile.pinHash.length > 0
      ? profile.pinHash
      : expectedPlain
      ? sha256Hex(expectedPlain)
      : sha256Hex('1001');
  const pinLength = expectedPlain ? expectedPlain.length : 4;

  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [showHint, setShowHint] = useState(false);

  const handleSubmitCode = useCallback(
    (code: string) => {
      const matchesPlain = Boolean(expectedPlain && code === expectedPlain);
      const matchesHash = sha256Hex(code) === expectedHash;
      if (matchesPlain || matchesHash) {
        setError('');
        onUnlock();
      } else {
        setError('Şifre eşleşmedi, tekrar dene.');
        setInput('');
      }
    },
    [expectedPlain, expectedHash, onUnlock]
  );

  const appendDigit = useCallback(
    (digit: string) => {
      setError('');
      setInput((prev) => {
        if (prev.length >= 8) return prev;
        const next = prev + digit;
        if (next.length === pinLength) {
          window.setTimeout(() => handleSubmitCode(next), 120);
        }
        return next;
      });
    },
    [pinLength, handleSubmitCode]
  );

  const handleBackspace = useCallback(() => {
    setError('');
    setInput((prev) => prev.slice(0, -1));
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && onClose) {
        onClose();
        return;
      }
      if (/^[0-9]$/.test(e.key)) {
        appendDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Enter' && input.length >= 4) {
        handleSubmitCode(input);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [appendDigit, handleBackspace, handleSubmitCode, input, onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Özel Bölüm Şifre Ekranı"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm text-[#F5F2EB] flex items-center justify-center p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-sm rounded-2xl border border-zinc-800 bg-[#121113] p-8 shadow-2xl space-y-6"
      >
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="absolute top-4 right-4 inline-flex items-center justify-center w-9 h-9 rounded-lg border border-zinc-800 bg-[#1A181D] text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="text-center space-y-2">
          <div className="w-12 h-12 mx-auto rounded-full border border-[#E2BF6B]/40 bg-[#1A181D] flex items-center justify-center text-[#E2BF6B] mb-3">
            <Lock className="w-5 h-5" aria-hidden="true" />
          </div>
          <p className="text-xs tracking-wider uppercase text-[#E2BF6B] font-medium">
            {profile.partnerOneName} &amp; {profile.partnerTwoName}
          </p>
          <h2 className="font-serif text-3xl font-semibold text-[#F5F2EB]">
            Özel Bölüm
          </h2>
          <p className="text-xs text-zinc-400 pt-1">
            Özel bölüme girmek için {pinLength} haneli tarih şifresini girin.
          </p>
        </div>

        {/* PIN dot slots */}
        <div className="flex items-center justify-center gap-3 py-2" aria-label="Şifre haneleri">
          {Array.from({ length: Math.max(pinLength, input.length) }).map((_, idx) => {
            const filled = idx < input.length;
            return (
              <span
                key={idx}
                className={`w-3.5 h-3.5 rounded-full border transition-all ${
                  filled
                    ? 'bg-[#9F1239] border-[#E2BF6B] scale-110'
                    : 'bg-[#0A090B] border-zinc-700'
                }`}
              />
            );
          })}
        </div>

        {error && (
          <p role="alert" className="text-center text-xs text-rose-400 font-medium">
            {error}
          </p>
        )}

        {/* Numeric Keypad */}
        <div className="grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => appendDigit(digit)}
              className="h-13 rounded-xl border border-zinc-800 bg-[#18161B] text-lg font-mono text-[#F5F2EB] hover:bg-zinc-800 hover:border-zinc-700 active:scale-95 transition-all cursor-pointer"
            >
              {digit}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setShowHint((prev) => !prev)}
            aria-label="Şifre ipucu"
            className="h-13 rounded-xl border border-zinc-800 bg-[#141316] text-xs font-medium text-[#E2BF6B] hover:bg-zinc-800 transition-colors flex items-center justify-center gap-1 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" aria-hidden="true" />
            <span>İpucu</span>
          </button>

          <button
            type="button"
            onClick={() => appendDigit('0')}
            className="h-13 rounded-xl border border-zinc-800 bg-[#18161B] text-lg font-mono text-[#F5F2EB] hover:bg-zinc-800 hover:border-zinc-700 active:scale-95 transition-all cursor-pointer"
          >
            0
          </button>

          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Sil"
            className="h-13 rounded-xl border border-zinc-800 bg-[#141316] text-zinc-300 hover:bg-zinc-800 transition-colors flex items-center justify-center cursor-pointer"
          >
            <Delete className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {showHint && (
          <div className="rounded-xl border border-zinc-800 bg-[#0A090B] px-4 py-3 text-center text-xs text-zinc-300">
            <span className="text-[#E2BF6B] font-medium">İpucu: </span>
            {profile.pinHint || 'Tanışma gün ve ayımız'}
          </div>
        )}
      </div>
    </div>
  );
}

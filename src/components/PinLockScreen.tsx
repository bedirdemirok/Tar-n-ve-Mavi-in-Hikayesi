import { Delete, HelpCircle, Lock } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { CoupleProfile } from '../types';

interface PinLockScreenProps {
  profile: CoupleProfile;
  onUnlock: () => void;
}

export function PinLockScreen({ profile, onUnlock }: PinLockScreenProps) {
  const expectedPin = profile.pinCode && profile.pinCode.length >= 4 ? profile.pinCode : '1001';
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [showHint, setShowHint] = useState(false);

  const handleSubmitCode = useCallback(
    (code: string) => {
      if (code === expectedPin) {
        setError('');
        onUnlock();
      } else {
        setError('Şifre eşleşmedi, tekrar dene.');
        setInput('');
      }
    },
    [expectedPin, onUnlock]
  );

  const appendDigit = useCallback(
    (digit: string) => {
      setError('');
      setInput((prev) => {
        if (prev.length >= expectedPin.length) return prev;
        const next = prev + digit;
        if (next.length === expectedPin.length) {
          window.setTimeout(() => handleSubmitCode(next), 120);
        }
        return next;
      });
    },
    [expectedPin.length, handleSubmitCode]
  );

  const handleBackspace = useCallback(() => {
    setError('');
    setInput((prev) => prev.slice(0, -1));
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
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
  }, [appendDigit, handleBackspace, handleSubmitCode, input]);

  return (
    <div className="min-h-screen bg-[#09090B] bg-[radial-gradient(ellipse_at_top,_rgba(159,18,57,0.18),_transparent_58%)] text-[#F5F2EB] flex items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-[#121113]/95 p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 mx-auto rounded-full border border-[#E2BF6B]/40 bg-[#1A181D] flex items-center justify-center text-[#E2BF6B] mb-3">
            <Lock className="w-5 h-5" aria-hidden="true" />
          </div>
          <p className="text-xs tracking-wider uppercase text-[#E2BF6B] font-medium">
            {profile.partnerOneName} &amp; {profile.partnerTwoName}
          </p>
          <h1 className="font-serif text-3xl font-semibold text-[#F5F2EB]">
            Tarçın Ve Maviş Hikaye Arşivi
          </h1>
          <p className="text-xs text-zinc-400 pt-1">
            Özel arşivi açmak için {expectedPin.length} haneli tarih şifresini girin.
          </p>
        </div>

        {/* PIN dot slots */}
        <div className="flex items-center justify-center gap-3 py-2" aria-label="Şifre haneleri">
          {Array.from({ length: expectedPin.length }).map((_, idx) => {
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

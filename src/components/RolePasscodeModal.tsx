import React, { useEffect, useState } from 'react';
import { Lock, X } from 'lucide-react';
import { resolveRolePasscode, type MemberRole } from '../hooks/useRoleGate';

interface RolePasscodeModalProps {
  isOpen: boolean;
  title?: string;
  onClose: () => void;
  onAuthenticated: (role: MemberRole) => void;
}

export const RolePasscodeModal: React.FC<RolePasscodeModalProps> = ({
  isOpen,
  title = 'Prens ve Prenses',
  onClose,
  onAuthenticated,
}) => {
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setPasscode('');
      setError('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const matched = resolveRolePasscode(passcode);
    if (!matched) {
      setError('Şifre hatalı.');
      return;
    }
    setPasscode('');
    setError('');
    onAuthenticated(matched);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-md rounded-2xl border border-[#E2BF6B]/40 bg-[#141318] text-[#F5F2EB] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Lock className="h-4 w-4 text-[#E2BF6B]" />
            <h2 className="text-base font-semibold">{title}</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-white/70 hover:bg-white/10" aria-label="Kapat">
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-sm text-white/75">Ekleme, düzenleme veya silme yapmak için şifreyi girin.</p>
          <input
            type="password"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="Şifre"
            autoFocus
            className="w-full rounded-xl border border-white/15 bg-[#1c1b22] px-4 py-2.5 text-sm text-white outline-none focus:border-[#E2BF6B]"
          />
          {error && <p className="text-xs text-rose-400">{error}</p>}
          <div className="flex justify-end">
            <button type="submit" className="rounded-xl bg-[#E2BF6B] px-5 py-2 text-sm font-medium text-[#141318]">
              Giriş
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
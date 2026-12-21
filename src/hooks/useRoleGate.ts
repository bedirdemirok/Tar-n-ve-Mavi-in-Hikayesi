import { useCallback, useState } from 'react';

export type MemberRole = 'Prens' | 'Prenses';

export const PRINCE_PASSCODE = 'mavişcan';
export const PRINCESS_PASSCODE = 'pamuknaz';

export function resolveRolePasscode(input: string): MemberRole | null {
const normalized = input.trim().toLocaleLowerCase('tr-TR');
if (normalized === PRINCE_PASSCODE.toLocaleLowerCase('tr-TR')) return 'Prens';
if (normalized === PRINCESS_PASSCODE.toLocaleLowerCase('tr-TR')) return 'Prenses';
return null;
}

export function useRoleGate() {
const [role, setRole] = useState<MemberRole | null>(null);
const [isOpen, setIsOpen] = useState(false);

const openGate = useCallback(() => {
setRole(null);
setIsOpen(true);
}, []);

const closeGate = useCallback(() => {
setRole(null);
setIsOpen(false);
}, []);

const unlockWithPasscode = useCallback((input: string): MemberRole | null => {
const matched = resolveRolePasscode(input);
if (matched) setRole(matched);
return matched;
}, []);

return {
role,
isUnlocked: role !== null,
isGateOpen: isOpen,
openGate,
closeGate,
unlockWithPasscode,
};
}
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Lock, PlusCircle, Pencil, Trash2, X, ImagePlus, Check } from 'lucide-react';
import type { MemoryEntry } from '../types';

export interface NewPrincePrincessMemoryInput {
badge: 'Prens' | 'Prenses';
monthYear: string;
title?: string;
  category?: string;
  location: string;
note: string;
imageDataUrl: string;
}

export interface UpdatePrincePrincessMemoryInput {
id: string;
title: string;
date: string;
location: string;
category: string;
story: string;
imageDataUrl?: string;
}

interface PrincePrincessMemoryModalProps {
isOpen: boolean;
onClose: () => void;
memories: MemoryEntry[];
onSubmitMemory: (input: NewPrincePrincessMemoryInput) => void;
onUpdateMemory: (input: UpdatePrincePrincessMemoryInput) => void;
onDeleteMemory: (id: string) => void;
}

const PRINCE_PASSCODE = 'mavişcan';
const PRINCESS_PASSCODE = 'pamuknaz';

async function compressImage(file: File): Promise<string> {
const dataUrl = await new Promise<string>((resolve, reject) => {
const reader = new FileReader();
reader.onload = () => resolve(String(reader.result || ''));
reader.onerror = () => reject(new Error('Fotoğraf okunamadı.'));
reader.readAsDataURL(file);
});
const img = await new Promise<HTMLImageElement>((resolve, reject) => {
const image = new Image();
image.onload = () => resolve(image);
image.onerror = () => reject(new Error('Görsel yüklenemedi.'));
image.src = dataUrl;
});
const maxSide = 1280;
const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
const canvas = document.createElement('canvas');
canvas.width = Math.max(1, Math.round((img.width || 1) * scale));
canvas.height = Math.max(1, Math.round((img.height || 1) * scale));
const ctx = canvas.getContext('2d');
if (!ctx) return dataUrl;
ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
return canvas.toDataURL('image/jpeg', 0.82);
}

export const PrincePrincessMemoryModal: React.FC<PrincePrincessMemoryModalProps> = ({
isOpen,
onClose,
memories,
onSubmitMemory,
onUpdateMemory,
onDeleteMemory,
}) => {
const [role, setRole] = useState<'Prens' | 'Prenses' | null>(null);
const unlocked = role !== null;
const [passcode, setPasscode] = useState('');
const [passError, setPassError] = useState('');
const [tab, setTab] = useState<'add' | 'manage'>('add');
const [search, setSearch] = useState('');

const [badge, setBadge] = useState<'Prens' | 'Prenses'>('Prens');
const [monthYear, setMonthYear] = useState(() => new Date().toISOString().slice(0, 7));
const [location, setLocation] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Özel');
const [note, setNote] = useState('');
const [imageDataUrl, setImageDataUrl] = useState('');
const [formError, setFormError] = useState('');
const [busy, setBusy] = useState(false);

const [editingId, setEditingId] = useState<string | null>(null);
const [editTitle, setEditTitle] = useState('');
const [editDate, setEditDate] = useState('');
const [editLocation, setEditLocation] = useState('');
const [editCategory, setEditCategory] = useState('Özel');
const [editStory, setEditStory] = useState('');
const [editImage, setEditImage] = useState<string | undefined>(undefined);
const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

const addFileRef = useRef<HTMLInputElement | null>(null);
const editFileRef = useRef<HTMLInputElement | null>(null);

useEffect(() => {
if (!isOpen) {
  setRole(null);
  setPasscode('');
  setPassError('');
  setFormError('');
  setEditingId(null);
  setConfirmDeleteId(null);
}
}, [isOpen]);

const filtered = useMemo(() => {
const q = search.trim().toLowerCase();
if (!q) return memories;
return memories.filter((m) =>
  [m.title, m.date, m.location, m.category, m.story]
    .filter(Boolean)
    .some((v) => String(v).toLowerCase().includes(q))
);
}, [memories, search]);

if (!isOpen) return null;

function handleUnlock(e: React.FormEvent) {
e.preventDefault();
const normalized = passcode.trim().toLocaleLowerCase('tr-TR');
if (normalized === PRINCE_PASSCODE.toLocaleLowerCase('tr-TR')) {
  setRole('Prens');
  setBadge('Prens');
  setPassError('');
  setPasscode('');
} else if (normalized === PRINCESS_PASSCODE.toLocaleLowerCase('tr-TR')) {
  setRole('Prenses');
  setBadge('Prenses');
  setPassError('');
  setPasscode('');
} else {
  setPassError('Şifre hatalı.');
}
}

async function onAddFile(e: React.ChangeEvent<HTMLInputElement>) {
const f = e.target.files?.[0];
if (!f) return;
setBusy(true);
setFormError('');
try {
  setImageDataUrl(await compressImage(f));
} catch (err) {
  setFormError(err instanceof Error ? err.message : 'Görsel okunamadı.');
} finally {
  setBusy(false);
}
}

async function onEditFile(e: React.ChangeEvent<HTMLInputElement>) {
const f = e.target.files?.[0];
if (!f) return;
setBusy(true);
try {
  setEditImage(await compressImage(f));
} finally {
  setBusy(false);
}
}

function submitNew(e: React.FormEvent) {
e.preventDefault();
// Fotoğraf opsiyonel
if (!location.trim()) {
  setFormError('Konum girin.');
  return;
}
onSubmitMemory({
  badge: role ?? badge,
  monthYear,
  title: title.trim() || location.trim() || 'Anı',
        category: category.trim() || 'Özel',
        location: location.trim(),
  note: note.trim(),
  imageDataUrl,
});
setLocation('');
    setTitle('');
    setCategory('Özel');
setNote('');
setImageDataUrl('');
setFormError('');
onClose();
}

function beginEdit(m: MemoryEntry) {
setEditingId(m.id);
setEditTitle(m.title || '');
setEditDate(m.date || '');
setEditLocation(m.location || '');
setEditCategory(String(m.category || 'Özel'));
setEditStory(m.story || '');
setEditImage(m.imageUrl || m.imageUrls?.[0]);
setConfirmDeleteId(null);
}

function saveEdit(e: React.FormEvent) {
e.preventDefault();
if (!editingId) return;
onUpdateMemory({
  id: editingId,
  title: editTitle.trim() || 'Anı',
  date: editDate.trim(),
  location: editLocation.trim(),
  category: editCategory.trim() || 'Özel',
  story: editStory.trim(),
  imageDataUrl: editImage,
});
setEditingId(null);
}

return (
<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4" role="dialog" aria-modal="true">
  <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#E2BF6B]/40 bg-[#141318] text-[#F5F2EB] shadow-2xl">
    <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
      <div className="flex items-center gap-2.5">
        <Lock className="h-4 w-4 text-[#E2BF6B]" />
        <h2 className="text-base font-semibold">Prens ve Prenses</h2>
      </div>
      <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-white/70 hover:bg-white/10" aria-label="Kapat">
        <X className="h-4 w-4" />
      </button>
    </div>

    {!unlocked ? (
      <form onSubmit={handleUnlock} className="p-6 space-y-4">
        <p className="text-sm text-white/75">Anı eklemek, düzenlemek veya silmek için şifreyi girin.</p>
        <input
          type="password"
          value={passcode}
          onChange={(e) => setPasscode(e.target.value)}
          placeholder="Şifre"
          autoFocus
          className="w-full rounded-xl border border-white/15 bg-[#1c1b22] px-4 py-2.5 text-sm text-white outline-none focus:border-[#E2BF6B]"
        />
        {passError && <p className="text-xs text-rose-400">{passError}</p>}
        <div className="flex justify-end">
          <button type="submit" className="rounded-xl bg-[#E2BF6B] px-5 py-2 text-sm font-medium text-[#141318]">Giriş</button>
        </div>
      </form>
    ) : (
      <div className="p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div className="flex gap-2">
            <button type="button" onClick={() => setTab('add')} className={'inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium ' + (tab === 'add' ? 'bg-[#E2BF6B] text-[#141318]' : 'bg-white/5 text-white/75')}>
              <PlusCircle className="h-4 w-4" /> Yeni Anı Ekle
            </button>
            <button type="button" onClick={() => setTab('manage')} className={'inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium ' + (tab === 'manage' ? 'bg-[#E2BF6B] text-[#141318]' : 'bg-white/5 text-white/75')}>
              <Pencil className="h-4 w-4" /> Düzenle / Sil ({memories.length})
            </button>
          </div>
        </div>

        {tab === 'add' ? (
          <form onSubmit={submitNew} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex items-center rounded-xl border border-[#E2BF6B]/40 bg-[#E2BF6B]/10 px-3.5 py-2 text-sm font-medium text-[#E2BF6B]">
                Aktif Rol: {role}
              </div>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Başlık" className="w-full rounded-xl border border-white/15 bg-[#1c1b22] px-3.5 py-2 text-sm text-white" />
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-xl border border-white/15 bg-[#1c1b22] px-3.5 py-2 text-sm text-white">
              <option value="Özel" className="bg-[#1c1b22]">Özel</option>
              <option value="Seyahat" className="bg-[#1c1b22]">Seyahat</option>
              <option value="Günlük" className="bg-[#1c1b22]">Günlük</option>
              <option value="Yıl Dönümü" className="bg-[#1c1b22]">Yıl Dönümü</option>
              <option value="Sürpriz" className="bg-[#1c1b22]">Sürpriz</option>
            </select>
            <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Konum" className="w-full rounded-xl border border-white/15 bg-[#1c1b22] px-3.5 py-2 text-sm text-white" />
            <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Not" className="w-full rounded-xl border border-white/15 bg-[#1c1b22] px-3.5 py-2 text-sm text-white" />
              <input ref={addFileRef} type="file" accept="image/*" multiple onChange={onAddFile} className="hidden" />
              <button type="button" onClick={() => addFileRef.current?.click()} className="inline-flex items-center gap-2 rounded-xl border border-dashed border-white/25 bg-[#1c1b22] px-4 py-3 text-sm">
                <ImagePlus className="h-4 w-4 text-[#E2BF6B]" />
                {busy ? 'İşleniyor...' : imageDataUrl ? 'Fotoğrafı Değiştir' : 'Fotoğraf Seç'}
              </button>
              {imageDataUrl && <img src={imageDataUrl} alt="Önizleme" className="mt-3 h-40 w-full rounded-xl object-cover" />}
            </div>
            {formError && <p className="text-xs text-rose-400">{formError}</p>}
            <div className="flex justify-end">
              <button type="submit" disabled={busy} className="rounded-xl bg-[#E2BF6B] px-5 py-2 text-sm font-semibold text-[#141318]">Yükle</button>
            </div>
          </form>
        ) : (
          <div className="space-y-3">
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Ara..." className="w-full rounded-xl border border-white/15 bg-[#1c1b22] px-3.5 py-2 text-sm text-white" />
            <div className="space-y-2.5 max-h-[52vh] overflow-y-auto pr-1">
              {filtered.map((m) => {
                const thumb = m.imageUrl || m.imageUrls?.[0];
                const isEd = editingId === m.id;
                return (
                  <div key={m.id} className="rounded-xl border border-white/10 bg-[#1c1b22] p-3.5 space-y-3">
                    {isEd ? (
                      <form onSubmit={saveEdit} className="space-y-2.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input type="text" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} placeholder="Başlık" className="rounded-lg border border-white/15 bg-[#141318] px-3 py-1.5 text-sm text-white" />
                          <input type="text" value={editDate} onChange={(e) => setEditDate(e.target.value)} placeholder="Tarih" className="rounded-lg border border-white/15 bg-[#141318] px-3 py-1.5 text-sm text-white" />
                          <input type="text" value={editLocation} onChange={(e) => setEditLocation(e.target.value)} placeholder="Konum" className="rounded-lg border border-white/15 bg-[#141318] px-3 py-1.5 text-sm text-white" />
                          <input type="text" value={editCategory} onChange={(e) => setEditCategory(e.target.value)} placeholder="Kategori" className="rounded-lg border border-white/15 bg-[#141318] px-3 py-1.5 text-sm text-white" />
                        </div>
                        <textarea rows={2} value={editStory} onChange={(e) => setEditStory(e.target.value)} placeholder="Not" className="w-full rounded-lg border border-white/15 bg-[#141318] px-3 py-1.5 text-sm text-white" />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <input ref={editFileRef} type="file" accept="image/*" multiple onChange={onEditFile} className="hidden" />
                            <button type="button" onClick={() => editFileRef.current?.click()} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs">Fotoğraf Değiştir</button>
                          </div>
                          <button type="submit" className="inline-flex items-center gap-1 rounded-lg bg-[#E2BF6B] px-3 py-1.5 text-xs font-semibold text-[#141318]"><Check className="h-3.5 w-3.5" /> Kaydet</button>
                        </div>
                      </form>
                    ) : (
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          {thumb && <img src={thumb} alt={m.title} className="h-14 w-14 shrink-0 rounded-lg object-cover" />}
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">{m.title}</p>
                            <p className="text-xs text-white/60">{[m.date, m.location, m.category].filter(Boolean).join(' • ')}</p>
                            {m.story && <p className="mt-1 text-xs text-white/75 line-clamp-2">{m.story}</p>}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button type="button" onClick={() => beginEdit(m)} className="rounded-lg border border-white/15 p-2 text-white/80 hover:border-[#E2BF6B]" title="Düzenle"><Pencil className="h-3.5 w-3.5" /></button>
                          {confirmDeleteId === m.id ? (
                            <button type="button" onClick={() => { onDeleteMemory(m.id); setConfirmDeleteId(null); }} className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-medium text-white">Sil</button>
                          ) : (
                            <button type="button" onClick={() => setConfirmDeleteId(m.id)} className="rounded-lg border border-white/15 p-2 text-rose-300 hover:border-rose-400" title="Sil"><Trash2 className="h-3.5 w-3.5" /></button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
              {filtered.length === 0 && <p className="py-8 text-center text-sm text-white/55">Kayıt bulunamadı.</p>}
            </div>
          </div>
        )}
      </div>
    )}
  </div>
</div>
);
};






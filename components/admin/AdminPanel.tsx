'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Icon } from '@/components/chat/icons';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { WorkspacePageHeader } from '@/components/workspace/WorkspaceShell';
import './admin.css';

type Status = 'draft' | 'published' | 'archived';
type AdminAnnouncement = {
  id: string; slug: string; title: string; excerpt: string; body: string; status: Status; pinned: boolean;
  publishedAt: string | null; expiresAt: string | null; createdAt: string; updatedAt: string;
  hasGift: boolean; giftLabel: string; giftBaseUrl: string; giftModel: string; giftClaimLimit: number | null; claimCount: number;
};
type FormState = {
  id: string; title: string; excerpt: string; body: string; status: Status; pinned: boolean; expiresAt: string;
  giftLabel: string; giftBaseUrl: string; giftModel: string; giftClaimLimit: string; giftKey: string;
  hasGift: boolean; removeGift: boolean;
};

const emptyForm = (): FormState => ({
  id: '', title: '', excerpt: '', body: '', status: 'published', pinned: false, expiresAt: '',
  giftLabel: '', giftBaseUrl: '', giftModel: '', giftClaimLimit: '', giftKey: '', hasGift: false, removeGift: false,
});

function toLocalInput(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const copy = {
  en: {
    eyebrow: 'ADMIN', pageTitle: 'Announcements & API key gifts', description: 'Publish announcements to every Neftis user, pin them, set an expiry, or attach an encrypted API key gift.',
    newAnnouncement: 'New announcement', editAnnouncement: 'Edit announcement', formHint: 'Published announcements appear in the in-flow strip on chat and workspace pages. Users can dismiss the strip.',
    title: 'Title', titlePh: 'Short, clear headline', excerpt: 'Summary', excerptPh: 'Optional one-line summary shown in the strip', body: 'Message', bodyPh: 'Write the full announcement. Line breaks are kept.',
    status: 'Status', draft: 'Draft', published: 'Published', archived: 'Archived', pinned: 'Pin at the top', expires: 'Expires at (optional)', expiresHint: 'Local time. Empty means no expiry. Expired announcements disappear automatically.',
    giftLegend: 'API key gift (optional)', giftHint: 'The key is verified, encrypted on the server and never shown again. Recipients claim it into their own AI connections; the key is never sent to the browser in plaintext.',
    giftLabel: 'Gift label', giftLabelPh: 'e.g. Groq free key batch 1', giftBaseUrl: 'Base URL', giftBaseUrlPh: 'Leave empty to detect from the key prefix', giftModel: 'Model ID', giftModelPh: 'Leave empty to auto-pick the first chat model',
    giftLimit: 'Claim limit', giftLimitPh: '0 or empty = unlimited', giftKey: 'API key', giftKeyNewPh: 'Paste the provider API key to verify and encrypt', giftKeyEditPh: 'Leave empty to keep the current key',
    giftKeyEditHint: 'Entering a new key re-verifies the provider. Changing Base URL or model also requires a new key.', giftActive: 'Gift is active for this announcement', removeGift: 'Remove gift', cancelRemove: 'Keep gift', willRemove: 'The gift will be removed when you save.', giftKept: 'Leave empty to keep it',
    save: 'Save announcement', saving: 'Saving…', update: 'Update announcement', reset: 'Reset form', cancelEdit: 'Cancel edit',
    listTitle: 'All announcements', all: 'All', loading: 'Loading announcements…', empty: 'No announcements yet. Create the first one on the left.',
    retry: 'Retry', refresh: 'Refresh', readFailed: 'Could not load announcements.', saveFailed: 'Could not save the announcement.', saved: 'Announcement saved.', deleted: 'Announcement deleted.', actionFailed: 'Action failed.',
    edit: 'Edit', delete: 'Delete', confirmDelete: 'Confirm delete', pin: 'Pin', unpin: 'Unpin', publish: 'Publish', unpublish: 'Move to draft', archive: 'Archive', restore: 'Restore to draft',
    claims: '{n} claimed', noLimit: 'No quota', expiresLabel: 'Expires', noExpiry: 'No expiry', gift: 'Gift', noGift: 'No gift', readOnlyHint: 'Only admin emails listed in NEFTIS_SUPERADMIN_EMAILS or NEFTIS_ADMIN_EMAILS can open this page.',
    publishedAt: 'Published', createdAt: 'Created', unpublished: 'Not published',
  },
  id: {
    eyebrow: 'ADMIN', pageTitle: 'Pengumuman & bansos API key', description: 'Terbitkan pengumuman ke semua pengguna Neftis, sematkan, atur kedaluwarsa, atau lampirkan hadiah API key terenkripsi.',
    newAnnouncement: 'Pengumuman baru', editAnnouncement: 'Edit pengumuman', formHint: 'Pengumuman berstatus terbit tampil sebagai strip di halaman chat dan workspace. Pengguna bisa menutupnya.',
    title: 'Judul', titlePh: 'Judul singkat dan jelas', excerpt: 'Ringkasan', excerptPh: 'Ringkasan satu baris opsional yang tampil di strip', body: 'Isi pengumuman', bodyPh: 'Tulis pengumuman lengkap. Baris baru dipertahankan.',
    status: 'Status', draft: 'Draf', published: 'Terbit', archived: 'Arsip', pinned: 'Sematkan di atas', expires: 'Kedaluwarsa (opsional)', expiresHint: 'Waktu lokal. Kosong berarti tanpa kedaluwarsa. Pengumuman kedaluwarsa hilang otomatis.',
    giftLegend: 'Hadiah API key (opsional)', giftHint: 'Key diverifikasi, dienkripsi di server, dan tidak ditampilkan lagi. Penerima menyimpannya ke koneksi AI miliknya; key tidak pernah dikirim ke browser dalam bentuk biasa.',
    giftLabel: 'Label hadiah', giftLabelPh: 'Contoh: Groq free key batch 1', giftBaseUrl: 'Base URL', giftBaseUrlPh: 'Kosongkan agar terdeteksi dari prefix key', giftModel: 'Model ID', giftModelPh: 'Kosongkan agar otomatis memilih model chat pertama',
    giftLimit: 'Batas klaim', giftLimitPh: '0 atau kosong = tanpa batas', giftKey: 'API key', giftKeyNewPh: 'Tempel API key provider untuk diverifikasi dan dienkripsi', giftKeyEditPh: 'Kosongkan untuk mempertahankan key saat ini',
    giftKeyEditHint: 'Key baru akan diverifikasi ulang ke provider. Mengubah Base URL atau model juga wajib memasukkan key baru.', giftActive: 'Hadiah aktif untuk pengumuman ini', removeGift: 'Hapus hadiah', cancelRemove: 'Pertahankan hadiah', willRemove: 'Hadiah akan dihapus saat kamu menyimpan.', giftKept: 'Kosongkan untuk mempertahankan',
    save: 'Simpan pengumuman', saving: 'Menyimpan…', update: 'Perbarui pengumuman', reset: 'Reset formulir', cancelEdit: 'Batal edit',
    listTitle: 'Semua pengumuman', all: 'Semua', loading: 'Memuat pengumuman…', empty: 'Belum ada pengumuman. Buat yang pertama di sebelah kiri.',
    retry: 'Coba lagi', refresh: 'Muat ulang', readFailed: 'Pengumuman gagal dimuat.', saveFailed: 'Pengumuman gagal disimpan.', saved: 'Pengumuman tersimpan.', deleted: 'Pengumuman dihapus.', actionFailed: 'Aksi gagal.',
    edit: 'Edit', delete: 'Hapus', confirmDelete: 'Yakin hapus?', pin: 'Sematkan', unpin: 'Lepas sematan', publish: 'Terbitkan', unpublish: 'Jadikan draf', archive: 'Arsipkan', restore: 'Kembalikan ke draf',
    claims: '{n} klaim', noLimit: 'Tanpa kuota', expiresLabel: 'Kedaluwarsa', noExpiry: 'Tanpa kedaluwarsa', gift: 'Hadiah', noGift: 'Tanpa hadiah', readOnlyHint: 'Hanya email admin di NEFTIS_SUPERADMIN_EMAILS atau NEFTIS_ADMIN_EMAILS yang bisa membuka halaman ini.',
    publishedAt: 'Terbit', createdAt: 'Dibuat', unpublished: 'Belum terbit',
  },
} as const;

export default function AdminPanel({ email }: { email: string }) {
  const { locale } = useLocale();
  const t = copy[locale === 'id' ? 'id' : 'en'];
  const [items, setItems] = useState<AdminAnnouncement[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [form, setForm] = useState<FormState>(emptyForm);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const [filter, setFilter] = useState<'all' | Status>('all');
  const filterValues = ['all', 'published', 'draft', 'archived'] as const;
  const [confirmDelete, setConfirmDelete] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/admin/announcements', { credentials: 'same-origin', cache: 'no-store' });
      const data = (await response.json().catch(() => ({}))) as { announcements?: AdminAnnouncement[]; error?: string };
      if (!response.ok) throw new Error(data.error || t.readFailed);
      setItems(Array.isArray(data.announcements) ? data.announcements : []);
      setListError('');
    } catch (error) {
      setListError(error instanceof Error ? error.message : t.readFailed);
    } finally { setLoading(false); }
  }, [t]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((prev) => ({ ...prev, [key]: value }));

  const startEdit = (item: AdminAnnouncement) => {
    setForm({
      id: item.id, title: item.title, excerpt: item.excerpt, body: item.body, status: item.status, pinned: item.pinned,
      expiresAt: toLocalInput(item.expiresAt), giftLabel: item.giftLabel, giftBaseUrl: item.giftBaseUrl, giftModel: item.giftModel,
      giftClaimLimit: item.giftClaimLimit && item.giftClaimLimit > 0 ? String(item.giftClaimLimit) : '',
      giftKey: '', hasGift: item.hasGift, removeGift: false,
    });
    setFormError(''); setNotice(''); setConfirmDelete('');
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const buildGift = () => {
    const key = form.giftKey.trim();
    const label = form.giftLabel.trim();
    const baseUrl = form.giftBaseUrl.trim();
    const model = form.giftModel.trim();
    const hasAny = Boolean(key || label || baseUrl || model || form.giftClaimLimit.trim());
    if (!form.id) return hasAny ? { label, baseUrl, model, claimLimit: form.giftClaimLimit, key } : undefined;
    if (form.hasGift) return { label, baseUrl, model, claimLimit: form.giftClaimLimit, key, remove: form.removeGift };
    if (form.removeGift) return { remove: true };
    return hasAny ? { label, baseUrl, model, claimLimit: form.giftClaimLimit, key } : undefined;
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setFormError(''); setNotice('');
    if (form.title.trim().length < 3) { setFormError(locale === 'id' ? 'Judul minimal 3 karakter.' : 'Title needs at least 3 characters.'); return; }
    if (!form.body.trim()) { setFormError(locale === 'id' ? 'Isi pengumuman wajib diisi.' : 'The message is required.'); return; }
    if (!form.id && !form.hasGift && (form.giftLabel.trim() || form.giftBaseUrl.trim() || form.giftModel.trim() || form.giftClaimLimit.trim()) && !form.giftKey.trim()) {
      setFormError(locale === 'id' ? 'API key hadiah wajib diisi.' : 'The gift API key is required.'); return;
    }
    setBusy(true);
    try {
      const payload: Record<string, unknown> = {
        title: form.title.trim(), excerpt: form.excerpt.trim(), body: form.body.trim(), status: form.status, pinned: form.pinned,
        expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
      };
      const gift = buildGift();
      if (gift) payload.gift = gift;
      const response = await fetch(form.id ? '/api/admin/announcements/' + encodeURIComponent(form.id) : '/api/admin/announcements', {
        method: form.id ? 'PATCH' : 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) throw new Error(data.error || t.saveFailed);
      setNotice(t.saved);
      setForm(emptyForm());
      setConfirmDelete('');
      await load();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : t.saveFailed);
    } finally { setBusy(false); }
  };

  const patch = async (id: string, body: Record<string, unknown>, success?: string) => {
    setListError(''); setNotice('');
    try {
      const response = await fetch('/api/admin/announcements/' + encodeURIComponent(id), {
        method: 'PATCH', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) throw new Error(data.error || t.actionFailed);
      if (success) setNotice(success);
      await load();
    } catch (error) {
      setListError(error instanceof Error ? error.message : t.actionFailed);
    }
  };

  const remove = async (id: string) => {
    if (confirmDelete !== id) { setConfirmDelete(id); return; }
    setListError(''); setNotice('');
    try {
      const response = await fetch('/api/admin/announcements/' + encodeURIComponent(id), { method: 'DELETE', credentials: 'same-origin' });
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) throw new Error(data.error || t.actionFailed);
      setConfirmDelete('');
      setNotice(t.deleted);
      if (form.id === id) setForm(emptyForm());
      await load();
    } catch (error) {
      setListError(error instanceof Error ? error.message : t.actionFailed);
    }
  };

  const shown = useMemo(() => filter === 'all' ? items : items.filter((item) => item.status === filter), [items, filter]);
  const counts = useMemo(() => ({
    all: items.length,
    published: items.filter((item) => item.status === 'published').length,
    draft: items.filter((item) => item.status === 'draft').length,
    archived: items.filter((item) => item.status === 'archived').length,
  }), [items]);
  const fmtDate = (iso: string | null) => iso ? new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso)) : '';
  const statusLabel = (status: Status) => status === 'published' ? t.published : status === 'draft' ? t.draft : t.archived;

  return (
    <div className='ad-content'>
      <WorkspacePageHeader
        eyebrow={t.eyebrow}
        title={t.pageTitle}
        description={t.description}
        actions={<button type='button' className='ad-primary-btn' onClick={() => { setForm(emptyForm()); setFormError(''); setNotice(''); }}><Icon name='plus' />{t.newAnnouncement}</button>}
      />
      <p className='ad-account-hint'>{email} · {t.readOnlyHint}</p>
      <div className='ad-grid'>
        <section className='ad-card ad-form-card' aria-label={form.id ? t.editAnnouncement : t.newAnnouncement}>
          <div className='ad-card-head'>
            <div><h2>{form.id ? t.editAnnouncement : t.newAnnouncement}</h2><p>{t.formHint}</p></div>
            {form.id && <button type='button' className='ad-ghost-btn' onClick={() => { setForm(emptyForm()); setFormError(''); }}><Icon name='x' />{t.cancelEdit}</button>}
          </div>
          <form className='ad-form' onSubmit={submit}>
            <label className='ad-field ad-span-2'><span>{t.title}</span><input value={form.title} maxLength={140} required placeholder={t.titlePh} onChange={(event) => setField('title', event.target.value)} /></label>
            <label className='ad-field ad-span-2'><span>{t.excerpt}</span><input value={form.excerpt} maxLength={280} placeholder={t.excerptPh} onChange={(event) => setField('excerpt', event.target.value)} /></label>
            <label className='ad-field ad-span-2'><span>{t.body}</span><textarea value={form.body} rows={6} maxLength={8000} required placeholder={t.bodyPh} onChange={(event) => setField('body', event.target.value)} /></label>
            <label className='ad-field'><span>{t.status}</span><select value={form.status} onChange={(event) => setField('status', event.target.value as Status)}><option value='published'>{t.published}</option><option value='draft'>{t.draft}</option><option value='archived'>{t.archived}</option></select></label>
            <label className='ad-field'><span>{t.expires}</span><input type='datetime-local' value={form.expiresAt} onChange={(event) => setField('expiresAt', event.target.value)} /><small>{t.expiresHint}</small></label>
            <label className='ad-check ad-span-2'><input type='checkbox' checked={form.pinned} onChange={(event) => setField('pinned', event.target.checked)} /><span>{t.pinned}</span></label>

            <fieldset className='ad-gift ad-span-2'>
              <legend><Icon name='gift' />{t.giftLegend}</legend>
              <p className='ad-gift-hint'>{t.giftHint}</p>
              {form.hasGift && !form.removeGift && (
                <div className='ad-gift-status'><span><Icon name='check' />{t.giftActive}</span><button type='button' className='ad-ghost-btn is-danger' onClick={() => setField('removeGift', true)}><Icon name='trash' />{t.removeGift}</button></div>
              )}
              {form.hasGift && form.removeGift && (
                <div className='ad-gift-status is-warning'><span>{t.willRemove}</span><button type='button' className='ad-ghost-btn' onClick={() => setField('removeGift', false)}>{t.cancelRemove}</button></div>
              )}
              {!(form.hasGift && form.removeGift) && (
                <div className='ad-gift-grid'>
                  <label className='ad-field'><span>{t.giftLabel}</span><input value={form.giftLabel} maxLength={80} placeholder={t.giftLabelPh} onChange={(event) => setField('giftLabel', event.target.value)} /></label>
                  <label className='ad-field'><span>{t.giftLimit}</span><input inputMode='numeric' value={form.giftClaimLimit} placeholder={t.giftLimitPh} onChange={(event) => setField('giftClaimLimit', event.target.value.replace(/[^0-9]/g, '').slice(0, 6))} /></label>
                  <label className='ad-field'><span>{t.giftBaseUrl}</span><input value={form.giftBaseUrl} maxLength={300} placeholder={t.giftBaseUrlPh} onChange={(event) => setField('giftBaseUrl', event.target.value)} /></label>
                  <label className='ad-field'><span>{t.giftModel}</span><input value={form.giftModel} maxLength={120} placeholder={t.giftModelPh} onChange={(event) => setField('giftModel', event.target.value)} /></label>
                  <label className='ad-field ad-span-2'><span>{t.giftKey}</span><input type='password' autoComplete='new-password' spellCheck={false} value={form.giftKey} placeholder={form.hasGift ? t.giftKeyEditPh : t.giftKeyNewPh} onChange={(event) => setField('giftKey', event.target.value)} /><small>{form.hasGift ? t.giftKeyEditHint : t.giftHint}</small></label>
                </div>
              )}
            </fieldset>

            {formError && <p className='ad-alert is-error ad-span-2' role='alert'>{formError}</p>}
            {notice && <p className='ad-alert is-ok ad-span-2' role='status'>{notice}</p>}
            <div className='ad-form-actions ad-span-2'>
              <button type='submit' className='ad-primary-btn' disabled={busy}><Icon name='check' />{busy ? t.saving : form.id ? t.update : t.save}</button>
              <button type='button' className='ad-ghost-btn' disabled={busy} onClick={() => { setForm(emptyForm()); setFormError(''); setNotice(''); }}><Icon name='refresh' />{form.id ? t.cancelEdit : t.reset}</button>
            </div>
          </form>
        </section>

        <section className='ad-card ad-list-card' aria-label={t.listTitle}>
          <div className='ad-card-head'>
            <div><h2>{t.listTitle}</h2><p>{items.length} {locale === 'id' ? 'pengumuman' : 'announcements'}</p></div>
            <button type='button' className='ad-ghost-btn' onClick={() => void load()} disabled={loading}><Icon name='refresh' />{t.refresh}</button>
          </div>
          <div className='ad-filters' role='tablist' aria-label={t.status}>
            {filterValues.map((value, index) => (
              <button
                key={value}
                type='button'
                role='tab'
                aria-selected={filter === value}
                tabIndex={filter === value ? 0 : -1}
                className={filter === value ? 'is-active' : ''}
                onClick={() => setFilter(value)}
                onKeyDown={(event) => {
                  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
                  event.preventDefault();
                  const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? filterValues.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + filterValues.length) % filterValues.length;
                  const next = filterValues[nextIndex];
                  setFilter(next);
                  requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(`.ad-filters [role="tab"]:nth-child(${nextIndex + 1})`)?.focus());
                }}
              >
                {value === 'all' ? t.all : statusLabel(value)} <span>{counts[value]}</span>
              </button>
            ))}
          </div>
          {listError && <div className='ad-alert is-error' role='alert'>{listError}</div>}
          {loading ? (
            <div className='ad-empty' role='status'>{t.loading}</div>
          ) : shown.length === 0 ? (
            <div className='ad-empty'>{t.empty}</div>
          ) : (
            <div className='ad-list'>
              {shown.map((item) => (
                <article key={item.id} className={'ad-item is-' + item.status}>
                  <div className='ad-item-head'>
                    <div className='ad-item-title'>
                      <h3>{item.title}</h3>
                      <div className='ad-badges'>
                        <span className={'ad-badge is-' + item.status}>{statusLabel(item.status)}</span>
                        {item.pinned && <span className='ad-badge'><Icon name='bookmark' />{t.pin}</span>}
                        {item.hasGift && <span className='ad-badge is-gift'><Icon name='gift' />{t.gift}</span>}
                      </div>
                    </div>
                    <div className='ad-item-actions'>
                      <button type='button' className='ad-mini-btn' onClick={() => startEdit(item)}><Icon name='edit' />{t.edit}</button>
                      {item.status === 'published' ? (
                        <>
                          <button type='button' className='ad-mini-btn' onClick={() => void patch(item.id, { status: 'draft' })}>{t.unpublish}</button>
                          <button type='button' className='ad-mini-btn' onClick={() => void patch(item.id, { status: 'archived' })}>{t.archive}</button>
                        </>
                      ) : (
                        <button type='button' className='ad-mini-btn is-primary' onClick={() => void patch(item.id, { status: 'published' })}>{t.publish}</button>
                      )}
                      <button type='button' className='ad-mini-btn' onClick={() => void patch(item.id, { pinned: !item.pinned })}>{item.pinned ? t.unpin : t.pin}</button>
                      <button type='button' className={'ad-mini-btn ' + (confirmDelete === item.id ? 'is-danger-solid' : 'is-danger')} onClick={() => void remove(item.id)} onBlur={() => { if (confirmDelete === item.id) setConfirmDelete(''); }}>{confirmDelete === item.id ? t.confirmDelete : t.delete}</button>
                    </div>
                  </div>
                  <p className='ad-item-excerpt'>{item.excerpt || item.body.slice(0, 180)}</p>
                  <div className='ad-item-meta'>
                    <span><Icon name='clock' />{t.publishedAt}: {item.publishedAt ? fmtDate(item.publishedAt) : t.unpublished}</span>
                    <span><Icon name='clock' />{t.expiresLabel}: {item.expiresAt ? fmtDate(item.expiresAt) : t.noExpiry}</span>
                    {item.hasGift && (
                      <span className='is-gift'><Icon name='key' />{item.giftLabel || item.giftModel || t.gift} · {item.giftClaimLimit && item.giftClaimLimit > 0 ? `${item.claimCount}/${item.giftClaimLimit}` : t.claims.replace('{n}', String(item.claimCount))}</span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

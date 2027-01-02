'use client';

import type { PublicLocale } from './copy';

const label = (locale: PublicLocale, en: string, id: string) => (locale === 'id' ? id : en);

export function HeroWorkspace({ locale }: { locale: PublicLocale }) {
  const t = (en: string, id: string) => label(locale, en, id);
  return (
    <div className="nf-ui nf-ui-hero" data-ui role="img" aria-label={t('Preview of the Neftis workspace with a sample chat and a generated PDF card', 'Pratinjau ruang kerja Neftis dengan contoh chat dan kartu PDF')}>
      <div className="nf-ui-topbar">
        <span className="nf-ui-mark" aria-hidden="true">N</span>
        <strong>Neftis</strong>
        <span className="nf-ui-top-mode">{t('Mode: Document', 'Mode: Dokumen')}</span>
        <span className="nf-ui-top-meta">{t('3 models on', '3 model aktif')}</span>
      </div>
      <div className="nf-ui-shell">
        <div className="nf-ui-rail">
          <span className="nf-ui-rail-title">{t('Threads', 'Thread')}</span>
          <span className="is-active">{t('Project report', 'Laporan proyek')}</span>
          <span>{t('Study plan', 'Rencana belajar')}</span>
          <span>{t('API cleanup', 'Perbaikan API')}</span>
          <span>{t('Meeting notes', 'Catatan rapat')}</span>
        </div>
        <div className="nf-ui-thread">
          <p className="nf-ui-user">{t('Turn these notes into a two-page PDF report.', 'Ringkas catatan ini jadi laporan PDF 2 halaman.')}</p>
          <div className="nf-ui-assistant">
            <div className="nf-ui-assistant-head"><strong>Groq</strong><span>llama-3.3-70b-versatile</span></div>
            <p>{t('The report is laid out in four sections. The first covers goals and project constraints.', 'Laporan disusun dalam empat bagian. Bagian pertama merangkum tujuan dan batasan proyek.')}</p>
            <div className="nf-ui-file">
              <span className="nf-ui-file-ext">PDF</span>
              <span className="nf-ui-file-copy"><strong>{t('project-report.pdf', 'laporan-proyek.pdf')}</strong><small>{t('Ready to download', 'Siap diunduh')}</small></span>
              <span className="nf-ui-file-action">{t('Download', 'Unduh')}</span>
            </div>
            <div className="nf-ui-meta"><span>{t('12 sec', '12 dtk')}</span><span>840 token</span><span>{t('Completed', 'Selesai')}</span></div>
          </div>
          <div className="nf-ui-composer">
            <span>{t('Ask anything in this thread...', 'Tanya apa saja di thread ini...')}</span>
            <span className="nf-ui-send">{t('Send', 'Kirim')}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ShowcaseFragment({ slide, locale }: { slide: string; locale: PublicLocale }) {
  const t = (en: string, id: string) => label(locale, en, id);
  if (slide === 'generate') {
    return (
      <div className="nf-ui nf-ui-square nf-ui-generate" data-ui role="img" aria-label={t('Preview of generating a PDF file in chat', 'Pratinjau pembuatan file PDF di chat')}>
        <div className="nf-ui-mode-row"><span>{t('Mode: Generate', 'Mode: Buat')}</span><span>{t('Format: PDF', 'Format: PDF')}</span></div>
        <p className="nf-ui-prompt">{t('Turn the weekly notes into a clean PDF report.', 'Ubah catatan mingguan jadi laporan PDF yang rapi.')}</p>
        <div className="nf-ui-formats" aria-hidden="true">
          {['PDF', 'DOCX', 'XLSX', 'PPTX', 'HTML', 'SVG'].map((format) => (
            <span key={format} className={format === 'PDF' ? 'is-active' : ''}>{format}</span>
          ))}
        </div>
        <div className="nf-ui-file nf-ui-file--large">
          <span className="nf-ui-file-ext">PDF</span>
          <span className="nf-ui-file-copy"><strong>laporan-mingguan.pdf</strong><small>{t('2 pages, ready to download', '2 halaman, siap diunduh')}</small></span>
          <span className="nf-ui-file-action">{t('Download', 'Unduh')}</span>
        </div>
        <div className="nf-ui-meta"><span>{t('15 document formats', '15 format dokumen')}</span><span>{t('Images, speech, video', 'Gambar, suara, video')}</span></div>
        <div className="nf-ui-composer"><span>{t('Add a section on next week...', 'Tambah bagian untuk minggu depan...')}</span><span className="nf-ui-send">{t('Send', 'Kirim')}</span></div>
      </div>
    );
  }

  if (slide === 'connect') {
    return (
      <div className="nf-ui nf-ui-square nf-ui-connect" data-ui role="img" aria-label={t('Preview of a provider connection form and a verified model', 'Pratinjau formulir koneksi provider dan model terverifikasi')}>
        <div className="nf-ui-mode-row"><span>{t('Provider connection', 'Koneksi provider')}</span><span>{t('Saved', 'Tersimpan')}</span></div>
        <div className="nf-ui-field"><span>{t('Provider', 'Provider')}</span><strong>Groq</strong></div>
        <div className="nf-ui-field"><span>Base URL</span><strong>https://api.groq.com/openai/v1</strong></div>
        <div className="nf-ui-field"><span>API key</span><strong>gsk_••••••••••••</strong></div>
        <div className="nf-ui-verified">{t('Key verified. Model list loaded.', 'Key terverifikasi. Daftar model dimuat.')}</div>
        <div className="nf-ui-model-row"><strong>llama-3.3-70b-versatile</strong><span>Chat</span></div>
        <div className="nf-ui-formats" aria-hidden="true"><span>Chat</span><span>Gambar</span><span>Audio</span><span>Video</span></div>
        <div className="nf-ui-meta"><span>{t('Encrypted in your account vault', 'Terenkripsi di vault akunmu')}</span></div>
      </div>
    );
  }

  return (
    <div className="nf-ui nf-ui-square nf-ui-chat" data-ui role="img" aria-label={t('Preview of a chat thread with a model, duration, and token count', 'Pratinjau thread chat dengan model, durasi, dan jumlah token')}>
      <div className="nf-ui-mode-row"><span>{t('Mode: Summarize', 'Mode: Ringkas')}</span><span>{t('Model: Groq', 'Model: Groq')}</span></div>
      <p className="nf-ui-user">{t('Pull three decisions from these notes and mark what is still open.', 'Ambil tiga keputusan dari catatan ini dan tandai yang belum selesai.')}</p>
      <div className="nf-ui-assistant">
        <div className="nf-ui-assistant-head"><strong>Groq</strong><span>llama-3.3-70b-versatile</span></div>
        <p>{t('Three decisions are recorded: the release moves to Friday, the import limit stays at 8, and the free route is capped per account.', 'Tiga keputusan tercatat: rilis pindah ke Jumat, batas impor tetap 8, dan rute gratis dibatasi per akun.')}</p>
        <div className="nf-ui-meta"><span>{t('18 sec', '18 dtk')}</span><span>1,240 token</span><span>{t('Completed', 'Selesai')}</span></div>
      </div>
      <p className="nf-ui-user nf-ui-user--short">{t('Turn those three into a table.', 'Ubah ketiganya jadi tabel.')}</p>
      <div className="nf-ui-assistant nf-ui-assistant--compact">
        <div className="nf-ui-table" aria-hidden="true">
          <span><strong>{t('Decision', 'Keputusan')}</strong><strong>{t('Status', 'Status')}</strong></span>
          <span><em>{t('Release day', 'Hari rilis')}</em><em>{t('Friday', 'Jumat')}</em></span>
          <span><em>{t('Import limit', 'Batas impor')}</em><em>8</em></span>
          <span><em>{t('Free route', 'Rute gratis')}</em><em>{t('Capped', 'Dibatasi')}</em></span>
        </div>
      </div>
      <div className="nf-ui-composer"><span>{t('Ask a follow-up...', 'Tanya lanjutan...')}</span><span className="nf-ui-send">{t('Send', 'Kirim')}</span></div>
    </div>
  );
}

export function ProviderFragment({ locale }: { locale: PublicLocale }) {
  const t = (en: string, id: string) => label(locale, en, id);
  return (
    <div className="nf-ui nf-ui-response nf-ui-provider" data-ui role="img" aria-label={t('Verified Groq connection card', 'Kartu koneksi Groq yang terverifikasi')}>
      <div className="nf-ui-response-head"><strong>Groq</strong><span className="nf-ui-badge">{t('Verified', 'Terverifikasi')}</span></div>
      <div className="nf-ui-field"><span>Base URL</span><strong>https://api.groq.com/openai/v1</strong></div>
      <div className="nf-ui-field"><span>API key</span><strong>gsk_••••••••••••</strong></div>
      <div className="nf-ui-model-row"><strong>llama-3.3-70b-versatile</strong><span>Chat</span></div>
    </div>
  );
}

export function DocumentFragment({ locale }: { locale: PublicLocale }) {
  const t = (en: string, id: string) => label(locale, en, id);
  return (
    <div className="nf-ui nf-ui-response nf-ui-document" data-ui role="img" aria-label={t('Chat reply with a generated PDF file card', 'Balasan chat dengan kartu file PDF')}>
      <p className="nf-ui-user">{t('Summarize these meeting notes into a one-page PDF.', 'Ringkas catatan rapat ini jadi 1 halaman PDF.')}</p>
      <div className="nf-ui-assistant">
        <div className="nf-ui-assistant-head"><strong>{t('Document ready', 'Dokumen siap')}</strong><span>PDF</span></div>
        <div className="nf-ui-file">
          <span className="nf-ui-file-ext">PDF</span>
          <span className="nf-ui-file-copy"><strong>{t('meeting-summary.pdf', 'ringkasan-rapat.pdf')}</strong><small>{t('1 page, ready to download', '1 halaman, siap diunduh')}</small></span>
          <span className="nf-ui-file-action">{t('Download', 'Unduh')}</span>
        </div>
        <div className="nf-ui-meta"><span>{t('Generated in this thread', 'Dibuat di thread ini')}</span><span>{t('Editable prompt', 'Prompt bisa diubah')}</span></div>
      </div>
    </div>
  );
}

export function ThinkingFragment({ locale }: { locale: PublicLocale }) {
  const t = (en: string, id: string) => label(locale, en, id);
  return (
    <div className="nf-ui nf-ui-response nf-ui-thinking" data-ui role="img" aria-label={t('Long thinking panel showing stages of a one hour task', 'Panel berpikir panjang yang menampilkan tahap tugas satu jam')}>
      <div className="nf-ui-thinking-head">
        <div><strong>{t('Thinking mode: up to 1 hour', 'Mode berpikir: sampai 1 jam')}</strong><span>{t('Long task in progress', 'Tugas panjang sedang berjalan')}</span></div>
        <span className="nf-ui-badge nf-ui-badge--running">{t('Running', 'Berjalan')}</span>
      </div>
      <div className="nf-ui-stages">
        <div className="is-done"><span className="nf-ui-dot" /><span>{t('Reading context and files', 'Membaca konteks dan file')}</span></div>
        <div className="is-active"><span className="nf-ui-dot" /><span>{t('Checking structure and edge cases', 'Memeriksa struktur dan kasus tepi')}</span></div>
        <div><span className="nf-ui-dot" /><span>{t('Writing the fix list', 'Menulis daftar perbaikan')}</span></div>
      </div>
      <div className="nf-ui-thinking-foot">{t('You can stop it at any time. The thread stays open.', 'Bisa dihentikan kapan saja. Thread tetap terbuka.')}</div>
    </div>
  );
}

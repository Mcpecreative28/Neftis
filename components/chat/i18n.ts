const en = {
  newChat: 'New chat', search: 'Search', chats: 'Chats', noChats: 'No chats yet',
  personality: 'Personality', connectors: 'Connectors', skills: 'Skills', plugins: 'Plugins', models: 'API and models',
  ask: 'What are we working on?', welcomeHint: 'Bring a question, a task, or a file. We’ll work through it together.', placeholder: 'Message Neftis', send: 'Send', stop: 'Stop', attach: 'Attach', photo: 'Photo', video: 'Video', document: 'Document',
  format: 'Format', dictate: 'Dictate', listen: 'Read aloud', menu: 'Menu', thinkLevel: 'Reasoning depth',
  tAuto: 'Auto', hAuto: 'Let the provider choose its native reasoning depth', autoRouter: 'Auto router', autoRouterHint: 'Pick the best verified model for each task, with automatic fallback', freeNote: 'No API key yet? Neftis uses Neftis Free (Free Claude Code local or server gateway) when available.', tOff: 'Off', tLow: 'Light', tMed: 'Balanced', tHigh: 'Deep', tMax: 'Maximum', tExtended: '1 hour',
  hExtended: 'Upper limit of 1 hour. Runs in server-sized segments and may call the model several times.',
  hOff: 'Use the model default', hLow: 'A small reasoning budget', hMed: 'A balanced reasoning budget', hHigh: 'A larger reasoning budget', hMax: 'The highest supported reasoning budget',
  bold: 'Bold', italic: 'Italic', strike: 'Strikethrough', code: 'Code', codeBlock: 'Code block', heading: 'Heading', quote: 'Quote', list: 'Bulleted list', numberedList: 'Numbered list', taskList: 'Task list',
  copy: 'Copy', copied: 'Copied', saveMd: 'Save .md', saveSkill: 'Save as skill', retry: 'Retry', edit: 'Edit', regenerate: 'Regenerate',
  save: 'Save', cancel: 'Cancel', remove: 'Remove', undo: 'Undo',
  sPrep: 'Request prepared', nTools: '{n} tools available', sUsing: 'Using {name}', sFallback: 'Switched after: {why}', sConn: 'connected in {ms} ms',
  sThink: 'Processing request', sFailedCount: '{n} failed', sContext: 'Preparing conversation context', sContextDetail: 'Organizing the recent messages and instructions', sFiles: 'Preparing {n} attachment(s)', sFilesDetail: 'Including your uploaded files with the model request', sModelRound: 'Requesting model response · Round {n}', sModelRequest: 'Sending the task to the selected model', completed: 'completed', sToolPrep: 'Preparing a tool call', sWrite: 'Writing the answer', working: 'Working', thought: 'Thought for {s}', finished: 'Finished in {s}', sContinue: 'Continuing the long task', sContinueDetail: 'Segment {n} started after the server time window',
  more: 'More', quickSettings: 'Quick settings', theme: 'Theme', language: 'Language', light: 'Light', dark: 'Dark', system: 'System',
  secondsShort: 's', tokens: 'tokens', responseDetails: 'Response details', latency: 'Latency', route: 'Route', inputTokens: 'Input tokens', outputTokens: 'Output tokens', steps: 'Execution steps',
  offlineHint: 'You are offline. Your draft will stay here until you reconnect.', modelFallback: 'The preferred model is temporarily unavailable. A verified fallback will be tried.',
  noConn: 'Add a working connection first', failed: 'The request failed', chatGone: 'Chat deleted', skillSaved: 'Skill saved', noMic: 'Dictation is not supported here', micPermission: 'Microphone permission was denied. Allow microphone access in your browser settings.', micNoAudio: 'No microphone input was detected.', micNetwork: 'Speech recognition could not reach the speech service. Check your connection.', micError: 'Voice input could not start. Try again.', 
  tooBig: 'Attachments are over 3 MB in total', reading: 'Reading files', connect: 'Connect', online: 'Connected', offline: 'No connection',
  i1t: 'Debug code', i1p: 'Help me find and fix the bug in this code:\n\n',
  i2t: 'Write', i2p: 'Write a clear, friendly message about ',
  i3t: 'Explain', i3p: 'Explain this to me like I am new to it, with examples: ',
  i4t: 'Brainstorm', i4p: 'Give me 10 creative ideas for ', i1d: 'Trace a problem and work through a fix.', i2d: 'Find a clear tone for a message.', i3d: 'Understand a topic with useful examples.', i4d: 'Explore directions before choosing one.',
  mAdd: 'Add connection', mPreset: 'Provider', mBase: 'Base URL or full chat endpoint', mKey: 'API key', mModelOpt: 'Model ID (optional)', mVerify: 'Verify and add', mVerifying: 'Verifying',
  mOk: 'Verified', mBad: 'Could not verify', mNoUnlocked: 'No usable models were verified for this API key.', mModels: '{n} models', mUnlocked: 'Unlocked', mLocked: 'Locked', mUntested: 'Not tested', mTest: 'Test models',
  mBalance: 'Balance', mEmpty: 'Out of credit', mOrder: 'The first connection is used first. If it fails or runs out, the next one takes over.',
  mMaxOut: 'Max output tokens', mMaxHint: 'Empty uses the provider default', mName: 'Name', mUp: 'Move up', mDown: 'Move down', mEnabled: 'Enabled', mModel: 'Model',
  pAbout: 'About you', pAboutPh: 'Name, work, language, anything useful', pCustom: 'Extra instructions', pCustomPh: 'How the assistant should behave', pStyle: 'Style',
  pDefault: 'Default', pFriendly: 'Friendly', pConcise: 'Concise', pFormal: 'Formal', pPlayful: 'Playful', pTeacher: 'Teacher', pCoder: 'Coder',
  kName: 'Name', kNamePh: 'Skill name', kText: 'Instructions', kTextPh: 'What the assistant should do', kAdd: 'Add skill', kSharpen: 'Sharpen',
  kSharpening: 'Sharpening', kApply: 'Apply', kDiscard: 'Discard', kEmpty: 'No skills yet', kHint: 'In chat: /skill Name: instructions',
  cName: 'Name (optional)', cUrl: 'Server URL', cToken: 'Token (optional)', cConnect: 'Connect', cConnecting: 'Connecting', cTools: '{n} tools', cEmpty: 'No servers yet', cOk: 'Connected',
  plTime: 'Date and time', plTimeD: 'Share the current date, time and time zone', plLang: 'Device language', plLangD: 'Reply in the language of this device',
  plBrief: 'Short answers', plBriefD: 'Prefer brief replies',
} as const;

export type Key = keyof typeof en;
export type T = (k: Key, p?: Record<string, string | number>) => string;

const id: Record<Key, string> = {
  newChat: 'Chat baru', search: 'Cari', chats: 'Chat', noChats: 'Belum ada chat',
  personality: 'Personality', connectors: 'Konektor', skills: 'Skills', plugins: 'Plugin', models: 'API dan model',
  ask: 'Apa yang ingin kita kerjakan?', welcomeHint: 'Mulai dari pertanyaan, tugas, atau file. Kita kerjakan bersama.', placeholder: 'Kirim pesan ke Neftis', send: 'Kirim', stop: 'Berhenti', attach: 'Lampirkan', photo: 'Foto', video: 'Video', document: 'Dokumen',
  format: 'Format', dictate: 'Dikte', listen: 'Bacakan', menu: 'Menu', thinkLevel: 'Kedalaman penalaran',
  tAuto: 'Otomatis', hAuto: 'Biarkan provider memilih kedalaman penalaran', autoRouter: 'Router otomatis', autoRouterHint: 'Pilih model terverifikasi terbaik untuk tiap tugas, dengan fallback otomatis', freeNote: 'Belum punya API key? Neftis memakai Neftis Free (Free Claude Code lokal atau gateway server) bila tersedia.', tOff: 'Nonaktif', tLow: 'Ringan', tMed: 'Seimbang', tHigh: 'Mendalam', tMax: 'Maksimum', tExtended: '1 jam',
  hExtended: 'Batas atas 1 jam. Dikerjakan bertahap per jendela server dan bisa memanggil model beberapa kali.',
  hOff: 'Gunakan pengaturan model', hLow: 'Anggaran penalaran kecil', hMed: 'Anggaran penalaran seimbang', hHigh: 'Anggaran penalaran lebih besar', hMax: 'Anggaran tertinggi yang didukung model',
  bold: 'Tebal', italic: 'Miring', strike: 'Coret', code: 'Kode', codeBlock: 'Blok kode', heading: 'Judul', quote: 'Kutipan', list: 'Daftar poin', numberedList: 'Daftar bernomor', taskList: 'Daftar tugas',
  copy: 'Salin', copied: 'Tersalin', saveMd: 'Simpan .md', saveSkill: 'Simpan jadi skill', retry: 'Coba lagi', edit: 'Edit', regenerate: 'Buat ulang',
  save: 'Simpan', cancel: 'Batal', remove: 'Hapus', undo: 'Urungkan',
  sPrep: 'Permintaan disiapkan', nTools: '{n} alat tersedia', sUsing: 'Memakai {name}', sFallback: 'Beralih setelah: {why}', sConn: 'tersambung dalam {ms} ms',
  sThink: 'Memproses permintaan', sFailedCount: '{n} gagal', sContext: 'Menyiapkan konteks percakapan', sContextDetail: 'Menyusun pesan dan instruksi yang relevan', sFiles: 'Menyiapkan {n} lampiran', sFilesDetail: 'Menyertakan file yang kamu unggah dalam permintaan model', sModelRound: 'Meminta respons model · Putaran {n}', sModelRequest: 'Mengirim tugas ke model yang dipilih', completed: 'selesai', sToolPrep: 'Menyiapkan pemanggilan alat', sWrite: 'Menyusun jawaban', working: 'Sedang mengerjakan', thought: 'Berpikir {s}', finished: 'Selesai dalam {s}', sContinue: 'Melanjutkan tugas panjang', sContinueDetail: 'Segmen {n} dimulai setelah jendela waktu server',
  more: 'Lainnya', quickSettings: 'Pengaturan cepat', theme: 'Tema', language: 'Bahasa', light: 'Terang', dark: 'Gelap', system: 'Sistem',
  secondsShort: 'dtk', tokens: 'token', responseDetails: 'Detail respons', latency: 'Latensi', route: 'Rute', inputTokens: 'Token masuk', outputTokens: 'Token keluar', steps: 'Tahapan eksekusi',
  offlineHint: 'Kamu sedang offline. Draf tetap tersimpan di sini sampai tersambung kembali.', modelFallback: 'Model utama sementara tidak tersedia. Neftis akan mencoba model cadangan yang terverifikasi.',
  noConn: 'Tambahkan koneksi yang berfungsi dulu', failed: 'Permintaan gagal', chatGone: 'Chat dihapus', skillSaved: 'Skill disimpan', noMic: 'Dikte tidak didukung di sini', micPermission: 'Izin mikrofon ditolak. Izinkan akses mikrofon di pengaturan browser.', micNoAudio: 'Tidak ada suara yang terdeteksi dari mikrofon.', micNetwork: 'Layanan pengenal suara tidak dapat dijangkau. Periksa koneksi internet.', micError: 'Input suara tidak dapat dimulai. Coba lagi.',
  tooBig: 'Total lampiran lebih dari 3 MB', reading: 'Membaca file', connect: 'Hubungkan', online: 'Terhubung', offline: 'Belum terhubung',
  i1t: 'Debug kode', i1p: 'Bantu aku cari dan perbaiki bug di kode ini:\n\n',
  i2t: 'Menulis', i2p: 'Tulis pesan yang jelas dan ramah tentang ',
  i3t: 'Jelaskan', i3p: 'Jelaskan ini seperti aku pemula, dengan contoh: ',
  i4t: 'Ide', i4p: 'Beri aku 10 ide kreatif untuk ', i1d: 'Telusuri masalah dan cari solusinya.', i2d: 'Susun pesan dengan nada yang tepat.', i3d: 'Pahami topik lewat contoh yang berguna.', i4d: 'Jelajahi beberapa pendekatan sebelum memilih.',
  mAdd: 'Tambah koneksi', mPreset: 'Penyedia', mBase: 'Base URL atau endpoint chat lengkap', mKey: 'API key', mModelOpt: 'Model ID (opsional)', mVerify: 'Verifikasi dan tambah', mVerifying: 'Memverifikasi',
  mOk: 'Terverifikasi', mBad: 'Gagal diverifikasi', mNoUnlocked: 'Tidak ada model yang berhasil diverifikasi untuk API key ini.', mModels: '{n} model', mUnlocked: 'Terbuka', mLocked: 'Terkunci', mUntested: 'Belum dites', mTest: 'Tes model',
  mBalance: 'Saldo', mEmpty: 'Kredit habis', mOrder: 'Koneksi pertama dipakai lebih dulu. Kalau gagal atau habis, koneksi berikutnya mengambil alih.',
  mMaxOut: 'Maks token keluaran', mMaxHint: 'Kosong memakai bawaan penyedia', mName: 'Nama', mUp: 'Naikkan', mDown: 'Turunkan', mEnabled: 'Aktif', mModel: 'Model',
  pAbout: 'Tentang kamu', pAboutPh: 'Nama, pekerjaan, bahasa, hal yang berguna', pCustom: 'Instruksi tambahan', pCustomPh: 'Cara asisten harus bersikap', pStyle: 'Gaya',
  pDefault: 'Bawaan', pFriendly: 'Ramah', pConcise: 'Ringkas', pFormal: 'Formal', pPlayful: 'Santai', pTeacher: 'Guru', pCoder: 'Programmer',
  kName: 'Nama', kNamePh: 'Nama skill', kText: 'Instruksi', kTextPh: 'Apa yang harus dilakukan asisten', kAdd: 'Tambah skill', kSharpen: 'Asah',
  kSharpening: 'Mengasah', kApply: 'Pakai', kDiscard: 'Buang', kEmpty: 'Belum ada skill', kHint: 'Di chat: /skill Nama: instruksi',
  cName: 'Nama (opsional)', cUrl: 'URL server', cToken: 'Token (opsional)', cConnect: 'Hubungkan', cConnecting: 'Menghubungkan', cTools: '{n} alat', cEmpty: 'Belum ada server', cOk: 'Terhubung',
  plTime: 'Tanggal dan waktu', plTimeD: 'Bagikan tanggal, jam, dan zona waktu saat ini', plLang: 'Bahasa perangkat', plLangD: 'Balas dengan bahasa perangkat ini',
  plBrief: 'Jawaban singkat', plBriefD: 'Utamakan balasan ringkas',
};

export function makeT(lang: string): T {
  const l = lang.toLowerCase();
  const dict: Record<Key, string> = l.startsWith('id') || l.startsWith('in') ? id : en;
  return (k, p) => {
    let s = dict[k] ?? en[k];
    if (p) for (const [a, b] of Object.entries(p)) s = s.replace('{' + a + '}', String(b));
    return s;
  };
}

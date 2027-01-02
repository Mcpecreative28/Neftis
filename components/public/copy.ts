export type PublicLocale = 'en' | 'id';

export type FeatureRow = [capability: string, neftis: string, single: string, subscription: string];
export type ShowcaseSlide = { id: string; tab: string; title: string; body: string };
export type HowStep = { lead: string; callLabel: string; callValue: string; callValueTwo?: string };
export type QaItem = { q: string; a: string };
export type QaGroup = { id: string; heading: string; items: QaItem[] };

export type PublicCopy = {
  nav: { about: string; faq: string; open: string; switchLabel: string; menu: string; close: string; home: string };
  footer: {
    contactHeading: string; contactNote: string; pagesHeading: string; pages: { label: string; href: string }[];
    codeHeading: string; codeLabel: string; codeNote: string; languageHeading: string;
    legal: string; giant: string;
  };
  landing: {
    metaTitle: string;
    headline: string[];
    standfirst: string;
    cta: string;
    statValue: string;
    statLabel: string;
    featureHeading: string;
    featureColumns: [string, string, string, string];
    features: FeatureRow[];
    showcase: {
      slides: ShowcaseSlide[];
      primary: string;
      secondary: string;
      caption: string;
    };
    howHeading: string;
    howNotes: string[];
    steps: HowStep[];
    faqHeading: string;
    faq: QaItem[];
    faqMore: string;
    closeHeadline: string[];
    closeBody: string;
    closeButton: string;
  };
  about: {
    metaTitle: string;
    headline: string;
    standfirst: string;
    sections: { heading: string; paragraphs: string[] }[];
    stackHeading: string;
    stackRows: [string, string][];
    contactHeading: string;
    contactBody: string;
    email: string;
    repoBody: string;
    repoNote: string;
    securityHeading: string;
    securityParagraphs: string[];
    faqLink: string;
    galleryHeading: string;
    galleryBody: string;
    galleryCaption: string;
  };
  faqPage: {
    metaTitle: string;
    headline: string;
    standfirst: string;
    galleryHeading: string;
    galleryBody: string;
    galleryCaption: string;
    groups: QaGroup[];
    contactHeading: string;
    contactBody: string;
    email: string;
  };
};

export const copy: Record<PublicLocale, PublicCopy> = {
  en: {
    nav: {
      about: 'About',
      faq: 'FAQ',
      open: 'Open workspace',
      switchLabel: 'Bahasa Indonesia',
      menu: 'Menu',
      close: 'Close',
      home: 'Neftis home',
    },
    footer: {
      contactHeading: 'Contact',
      contactNote: 'Security reports and data requests go to this inbox.',
      pagesHeading: 'Pages',
      pages: [
        { label: 'About', href: '/about' },
        { label: 'FAQ', href: '/faq' },
        { label: 'Open workspace', href: '/ai' },
      ],
      codeHeading: 'Code',
      codeLabel: 'Mcpecreative28/Neftis on GitHub',
      codeNote: 'Public repository. No open-source license has been added, so all rights remain with the maintainer.',
      languageHeading: 'Language',
      legal: 'Neftis is maintained by its owner. Source is public without an open-source license.',
      giant: 'NEFTIS',
    },
    landing: {
      metaTitle: 'Neftis — AI workspace on your phone',
      headline: ['AI on your', 'phone.'],
      standfirst: 'A browser workspace for chat, documents, images, audio, and video. Bring your own API key, or use the free route when the server has one configured.',
      cta: 'Open workspace',
      statValue: '60',
      statLabel: 'provider presets in the picker',
      featureHeading: 'What changes',
      featureColumns: ['What you need', 'Neftis', 'Single-provider chat', 'Subscription assistant'],
      features: [
        ['Working providers', 'OpenAI-compatible, Anthropic, Gemini, and 60 presets', 'The one provider it ships with', 'The vendor’s own models'],
        ['API key', 'Yours, in an encrypted account vault', 'The app’s key, in the app’s account', 'Included in the monthly fee'],
        ['Start without a key', 'Local gateway, or a hosted free route when configured', 'Rarely offered', 'Usually a paid trial'],
        ['Files from chat', '15 document formats, plus images, speech, and video', 'Mostly text replies', 'Depends on the plan'],
        ['Chat modes', '72 task modes across 7 groups', 'A short preset list', 'A few fixed options'],
        ['Saved connections', 'Up to 8 provider connections per account', 'One account per provider', 'One vendor account'],
        ['Connectors', 'MCP servers with encrypted credentials', 'Plugins inside one app', 'Vendor integrations'],
        ['Conversation storage', 'Threads stay in this browser; memories sync when configured', 'Stored in the vendor account', 'Stored in the vendor account'],
        ['Price of entry', 'An account and a key or free route', 'The provider’s price', 'A monthly subscription'],
      ],
      showcase: {
        slides: [
          {
            id: 'chat',
            tab: 'Chat',
            title: 'Ask once, keep the thread.',
            body: 'Pick a verified model, set the task mode, and keep files and answers together. A reply can show which model answered, how long it took, and the token count.',
          },
          {
            id: 'generate',
            tab: 'Generate',
            title: 'Pick a format, get a file.',
            body: 'Ask for a PDF, a slide deck, a spreadsheet, or an image in the same thread. When the selected model supports that output, the result arrives as a preview or a download card.',
          },
          {
            id: 'connect',
            tab: 'Connect',
            title: 'Your keys, your endpoints.',
            body: 'Add a base URL and key, test the connection, and see which models can chat, read images, or produce audio before you rely on them. Saved keys are not sent back to the browser.',
          },
        ],
        primary: 'Open workspace',
        secondary: 'Read the FAQ',
        caption: 'Interface fragments use sample data.',
      },
      howHeading: 'Three moves',
      howNotes: ['72 task modes in 7 groups', '15 document formats from one prompt', '8 saved provider connections per account'],
      steps: [
        {
          lead: 'First, connect a provider.',
          callLabel: 'Base URL and API key',
          callValue: 'https://api.groq.com/openai/v1',
          callValueTwo: 'gsk_••••••••••••',
        },
        {
          lead: 'Then, ask for the file in the same thread.',
          callLabel: 'Prompt',
          callValue: 'Summarize these meeting notes into a one-page PDF.',
        },
        {
          lead: 'Last, let a long task keep working.',
          callLabel: 'Thinking mode: up to 1 hour',
          callValue: 'Audit this project structure and write a fix list.',
        },
      ],
      faqHeading: 'Before you open it',
      faq: [
        {
          q: 'Is Neftis free?',
          a: 'Neftis does not charge a subscription. You pay your AI provider directly, and many providers have a free tier. A shared free route only works when this deployment has one configured.',
        },
        {
          q: 'Can I use it without an API key?',
          a: 'Only when the server operator has configured the shared free route, or when a local gateway such as Free Claude Code is running and allowed. Otherwise you need a key from a provider, including free-tier keys.',
        },
        {
          q: 'Which providers can I connect?',
          a: 'OpenAI-compatible endpoints, Anthropic Messages endpoints, and Gemini endpoints. The picker includes 60 presets, from local routers to hosted APIs, and one account can save up to 8 provider connections.',
        },
        {
          q: 'Can I make images, files, and video?',
          a: 'Documents cover 15 formats, including PDF, Word, Excel, PowerPoint, HTML, and Markdown. Image, speech, and video output depend on the model and provider you connect.',
        },
        {
          q: 'Does it work on a cheap phone?',
          a: 'Neftis runs in the browser, so no desktop setup is required. Large generated files and long threads still use more memory, and a slow connection makes everything slower.',
        },
        {
          q: 'Where are my conversations and keys kept?',
          a: 'Threads stay in this browser’s local storage. Provider and connector credentials live in an encrypted, account-scoped server vault. Memories sync to your account when the database is configured.',
        },
      ],
      faqMore: 'All questions',
      closeHeadline: ['The desk is', 'your phone.'],
      closeBody: 'Open Neftis in the browser, connect a provider, and keep the thread on the device you carry.',
      closeButton: 'Open workspace',
    },
    about: {
      metaTitle: 'About Neftis — A private AI workspace for your phone',
      headline: 'About Neftis',
      standfirst: 'Neftis is a browser-based AI workspace built around one constraint: the device you already own.',
      sections: [
        {
          heading: 'Why it exists',
          paragraphs: [
            'Most AI tools assume a laptop, a stable setup, and a monthly subscription. Plenty of students and young developers have a phone, often a slow one, and a browser.',
            'Neftis puts chat, task modes, provider keys, file generation, memory, and connectors into one workspace that opens there. You choose the provider. The workspace does not tie you to one.',
          ],
        },
        {
          heading: 'What it does',
          paragraphs: [
            'A chat thread can switch between 72 task modes and several saved provider models. A request can turn into a document, an image, a piece of audio, or a video job when the connected model supports that output.',
            'The same account can hold connector credentials, synced memories, usage records, and announcements from the operator. The interface ships in Indonesian and English.',
          ],
        },
      ],
      stackHeading: 'How it is put together',
      stackRows: [
        ['Browser', 'Next.js pages keep threads and settings in local storage. A service worker makes the app installable and handles notification clicks.'],
        ['Server', 'Route handlers on Vercel read the encrypted vault, call your chosen provider, and keep API keys out of client responses.'],
        ['Database', 'Neon Postgres stores accounts, encrypted credentials, synced memories, usage events, announcements, and job state. Neon Auth handles sign-in.'],
        ['Provider', 'Your AI provider receives the prompt and files you send. Its own terms and data policy apply to that request.'],
      ],
      contactHeading: 'Owner and contact',
      contactBody: 'Neftis is maintained by the owner of the Mcpecreative28/Neftis repository. For admin requests, security reports, or data deletion, email:',
      email: 'ryoga9753@gmail.com',
      repoBody: 'The source lives in a public GitHub repository.',
      repoNote: 'No open-source license has been added, so all rights remain with the maintainer.',
      securityHeading: 'Security',
      securityParagraphs: [
        'Provider and connector credentials are encrypted with AES-256-GCM using a key held on the server. Admin routes require an email allowlist from environment variables. Sensitive mutations check origin and use database-backed rate limits, and responses carry a Content Security Policy and transport headers.',
        'These controls reduce exposure; they do not make a service impossible to break. The deployment operator controls the server and its encryption key, so there is no end-to-end encryption against the operator. Report vulnerabilities to the owner by email instead of a public issue. There is no bug bounty program.',
      ],
      faqLink: 'Read the FAQ',
      galleryHeading: 'Inside the workspace',
      galleryBody: 'Four fragments from the interface, with sample data in every field.',
      galleryCaption: 'Interface fragments use sample data.',
    },
    faqPage: {
      metaTitle: 'Neftis FAQ — AI chat, models, connectors and privacy',
      headline: 'Questions and answers.',
      standfirst: 'How accounts, keys, generation, and data work on Neftis. Answers stay open so you can scan them.',
      galleryHeading: 'The workspace in four fragments',
      galleryBody: 'A sample of chat, file generation, provider setup, and long running tasks before you open the app.',
      galleryCaption: 'Interface fragments use sample data.',
      groups: [
        {
          id: 'product',
          heading: 'Product',
          items: [
            { q: 'What is Neftis?', a: 'A browser AI workspace with chat, task modes, document and media generation, memory, and MCP connectors. It runs at neftis.vercel.app and can be installed to a phone home screen.' },
            { q: 'Do I need a laptop or a fast phone?', a: 'No laptop is required. Neftis runs in a browser, including mobile browsers. Long threads, large files, and video jobs use more memory, and the free route is rate-limited.' },
            { q: 'Is there a subscription?', a: 'Neftis does not charge one. Provider usage is between you and the provider whose key you connect. The repository is public, and you can run your own deployment if you have the infrastructure.' },
            { q: 'Which chat modes are included?', a: 'There are 72 modes in 7 groups: everyday tasks, code, documents, learning, visual work, audio, and automation. A mode changes the instructions sent to the model; it does not add capabilities the model lacks.' },
            { q: 'How many connections can I save?', a: 'Up to 8 provider connections per account. The provider picker carries 60 presets, and you can also enter a custom base URL and model ID.' },
          ],
        },
        {
          id: 'keys',
          heading: 'Keys and providers',
          items: [
            { q: 'Does Neftis give me free API keys?', a: 'No. The public free-claude-code repository lists provider presets and setup notes; keys stay yours and come from each provider. If the deployment operator sets NEFTIS_FREE_LLM_* or runs a reachable local gateway, a shared free route can be enabled for everyone.' },
            { q: 'Which providers and base URLs work?', a: 'OpenAI-compatible endpoints that expose chat completions, Anthropic Messages endpoints, and Gemini endpoints. Neftis also saves custom base URLs and checks model capabilities from provider metadata and model names. Capability labels can be inferred, so confirm a model in the provider console when output matters.' },
            { q: 'How are my keys stored?', a: 'When NEFTIS_CREDENTIAL_ENCRYPTION_KEY is configured, provider and connector keys are encrypted with AES-256-GCM and tied to your user ID in Neon Postgres. The server decrypts a key for a request and does not return saved keys to the browser. This is server-side encryption, not end-to-end encryption: whoever controls the deployment can access the server key and database.' },
            { q: 'Why does a model show as unsupported?', a: 'Neftis reads metadata when a provider exposes it and otherwise infers capability from the model name. An endpoint may block a model, a key may lack access, or a model may not support images, audio, or tools. The verification step reports the provider response when a check fails.' },
          ],
        },
        {
          id: 'output',
          heading: 'Files and media',
          items: [
            { q: 'Which document formats can I generate?', a: 'PDF, DOCX, XLSX, PPTX, ODT, RTF, Markdown, TXT, HTML, CSV, TSV, JSON, XML, YAML, and SVG. Documents are produced from the selected model’s text response, so the model must be able to return the requested structure.' },
            { q: 'Can it generate images, audio, and video?', a: 'Yes, when the connected model and provider support the output and your key has access. Image and speech generation return media in the card; video jobs are created and polled through the same generation route. A text-only model cannot produce these outputs.' },
            { q: 'Can I read PDFs and images in chat?', a: 'You can attach text, images, and PDFs. Whether the model reads them depends on its input capabilities: some models accept images, some accept documents, and some accept text only.' },
          ],
        },
        {
          id: 'data',
          heading: 'Privacy and security',
          items: [
            { q: 'What data leaves my browser?', a: 'When you send a message, the app sends the prompt, selected attachment content, and the chosen model settings to the Neftis server. The server forwards that request to your provider. Account and vault calls go to Neon through the server.' },
            { q: 'Where are conversations stored?', a: 'Conversation threads and most workspace preferences are kept in this browser’s local storage. Memories sync to your account when the database is configured. Clearing site data removes local threads; it does not remove server records.' },
            { q: 'Can I delete my data?', a: 'There is no self-serve delete-account button yet. Email the owner from the address on your account to request deletion of server records. You can remove local threads by clearing site data, and you can delete saved provider connections in Settings.' },
            { q: 'How do announcements and notifications work?', a: 'Announcements appear in the app for everyone and can include a claimable API-key gift from the operator. Browser notifications are raised by the open app or installed PWA. There is no push server, so notifications do not arrive while Neftis is closed.' },
            { q: 'How do I report a security issue?', a: 'Email the owner at the contact address. Do not open a public issue with exploit details. Include the affected page or route, the steps to reproduce, and what data you believe is exposed. There is no paid disclosure program.' },
          ],
        },
      ],
      contactHeading: 'Still stuck?',
      contactBody: 'Send the details to the owner. Email is the fastest route for account, deletion, and security requests.',
      email: 'ryoga9753@gmail.com',
    },
  },
  id: {
    nav: {
      about: 'Tentang',
      faq: 'FAQ',
      open: 'Buka workspace',
      switchLabel: 'English',
      menu: 'Menu',
      close: 'Tutup',
      home: 'Beranda Neftis',
    },
    footer: {
      contactHeading: 'Kontak',
      contactNote: 'Laporan keamanan dan permintaan data masuk ke inbox ini.',
      pagesHeading: 'Halaman',
      pages: [
        { label: 'Tentang', href: '/about' },
        { label: 'FAQ', href: '/faq' },
        { label: 'Buka workspace', href: '/ai' },
      ],
      codeHeading: 'Kode',
      codeLabel: 'Mcpecreative28/Neftis di GitHub',
      codeNote: 'Repo publik. Belum ada lisensi open-source, jadi semua hak tetap ada pada pemelihara.',
      languageHeading: 'Bahasa',
      legal: 'Neftis dikelola oleh pemiliknya. Source publik tanpa lisensi open-source.',
      giant: 'NEFTIS',
    },
    landing: {
      metaTitle: 'Neftis — Ruang kerja AI di ponselmu',
      headline: ['AI di', 'ponselmu.'],
      standfirst: 'Ruang kerja di browser untuk chat, dokumen, gambar, audio, dan video. Pakai API key milikmu, atau rute gratis kalau server menyediakannya.',
      cta: 'Buka workspace',
      statValue: '60',
      statLabel: 'preset provider di picker',
      featureHeading: 'Yang berubah',
      featureColumns: ['Yang kamu butuh', 'Neftis', 'Chat satu provider', 'Asisten langganan'],
      features: [
        ['Provider yang bisa dipakai', 'OpenAI-compatible, Anthropic, Gemini, dan 60 preset', 'Satu provider bawaan aplikasi', 'Model milik vendornya saja'],
        ['API key', 'Milikmu, di vault akun yang terenkripsi', 'Key aplikasi, di akun aplikasi', 'Sudah termasuk biaya bulanan'],
        ['Mulai tanpa key', 'Gateway lokal, atau rute gratis kalau server menyiapkannya', 'Jarang tersedia', 'Biasanya cuma trial berbayar'],
        ['File dari chat', '15 format dokumen, plus gambar, suara, dan video', 'Kebanyakan balasan teks', 'Tergantung paket'],
        ['Mode chat', '72 mode tugas dalam 7 kelompok', 'Daftar preset yang pendek', 'Beberapa opsi tetap'],
        ['Koneksi tersimpan', 'Maksimal 8 koneksi provider per akun', 'Satu akun untuk satu provider', 'Satu akun vendor'],
        ['Konektor', 'Server MCP dengan kredensial terenkripsi', 'Plugin di dalam satu aplikasi', 'Integrasi dari vendor'],
        ['Penyimpanan percakapan', 'Thread di browser ini; memori sinkron kalau database aktif', 'Disimpan di akun vendor', 'Disimpan di akun vendor'],
        ['Biaya masuk', 'Akun dan key atau rute gratis', 'Harga provider', 'Langganan bulanan'],
      ],
      showcase: {
        slides: [
          {
            id: 'chat',
            tab: 'Chat',
            title: 'Satu thread, banyak langkah.',
            body: 'Pilih model terverifikasi, atur mode tugas, lalu simpan file dan jawaban di satu tempat. Balasan bisa menampilkan model yang menjawab, durasinya, dan jumlah token.',
          },
          {
            id: 'generate',
            tab: 'Buat',
            title: 'Pilih format, dapat file.',
            body: 'Minta PDF, slide, spreadsheet, atau gambar di thread yang sama. Kalau model yang dipilih mendukung output itu, hasilnya muncul sebagai pratinjau atau kartu unduhan.',
          },
          {
            id: 'connect',
            tab: 'Konek',
            title: 'Key dan endpoint milikmu.',
            body: 'Tambah base URL dan key, tes koneksi, lalu lihat model mana yang bisa chat, membaca gambar, atau menghasilkan audio sebelum dipakai. Key tersimpan tidak dikirim balik ke browser.',
          },
        ],
        primary: 'Buka workspace',
        secondary: 'Baca FAQ',
        caption: 'Cuplikan antarmuka memakai data contoh.',
      },
      howHeading: 'Tiga langkah',
      howNotes: ['72 mode tugas dalam 7 kelompok', '15 format dokumen dari satu prompt', '8 koneksi provider per akun'],
      steps: [
        {
          lead: 'Pertama, hubungkan provider.',
          callLabel: 'Base URL dan API key',
          callValue: 'https://api.groq.com/openai/v1',
          callValueTwo: 'gsk_••••••••••••',
        },
        {
          lead: 'Lalu, minta file di thread yang sama.',
          callLabel: 'Prompt',
          callValue: 'Ringkas catatan rapat ini jadi 1 halaman PDF.',
        },
        {
          lead: 'Terakhir, biarkan tugas panjang tetap jalan.',
          callLabel: 'Mode berpikir: sampai 1 jam',
          callValue: 'Audit struktur proyek ini dan tulis daftar perbaikannya.',
        },
      ],
      faqHeading: 'Sebelum masuk',
      faq: [
        {
          q: 'Neftis gratis?',
          a: 'Neftis tidak menarik langganan. Kamu membayar provider AI langsung, dan banyak provider punya tier gratis. Rute gratis bersama hanya jalan kalau deployment ini menyiapkannya.',
        },
        {
          q: 'Bisa dipakai tanpa API key?',
          a: 'Hanya kalau operator server menyiapkan rute gratis bersama, atau gateway lokal seperti Free Claude Code berjalan dan diizinkan. Selain itu kamu perlu key dari provider, termasuk key tier gratis.',
        },
        {
          q: 'Provider apa saja yang bisa disambungkan?',
          a: 'Endpoint OpenAI-compatible, Anthropic Messages, dan Gemini. Picker berisi 60 preset, dari router lokal sampai API berbayar, dan satu akun bisa menyimpan maksimal 8 koneksi provider.',
        },
        {
          q: 'Bisa membuat gambar, file, dan video?',
          a: 'Dokumen mencakup 15 format, termasuk PDF, Word, Excel, PowerPoint, HTML, dan Markdown. Output gambar, suara, dan video tergantung model dan provider yang kamu sambungkan.',
        },
        {
          q: 'Jalan di ponsel murah?',
          a: 'Neftis jalan di browser, jadi tidak butuh setup desktop. File besar dan thread panjang tetap memakai memori lebih banyak, dan koneksi lambat membuat semuanya lebih lambat.',
        },
        {
          q: 'Percakapan dan key disimpan di mana?',
          a: 'Thread tersimpan di local storage browser ini. Kredensial provider dan konektor ada di vault server yang terenkripsi dan terikat ke akun. Memori sinkron ke akun kalau database aktif.',
        },
      ],
      faqMore: 'Semua pertanyaan',
      closeHeadline: ['Mejanya di', 'ponsel.'],
      closeBody: 'Buka Neftis di browser, sambungkan provider, dan lanjutkan thread di perangkat yang kamu bawa.',
      closeButton: 'Buka workspace',
    },
    about: {
      metaTitle: 'Tentang Neftis — Ruang kerja AI pribadi di ponsel',
      headline: 'Tentang Neftis',
      standfirst: 'Neftis adalah ruang kerja AI berbasis browser yang dibangun dengan satu batasan: perangkat yang sudah kamu miliki.',
      sections: [
        {
          heading: 'Kenapa ada',
          paragraphs: [
            'Kebanyakan alat AI mengandaikan laptop, koneksi stabil, dan langganan bulanan. Banyak pelajar dan developer muda cuma punya ponsel, sering yang lambat, dan browser.',
            'Neftis menaruh chat, mode tugas, key provider, pembuatan file, memori, dan konektor dalam satu ruang kerja yang bisa dibuka di situ. Kamu memilih provider. Ruang kerjanya tidak mengunci kamu ke satu vendor.',
          ],
        },
        {
          heading: 'Apa yang bisa dilakukan',
          paragraphs: [
            'Satu thread bisa berpindah di antara 72 mode tugas dan beberapa model provider tersimpan. Permintaan bisa berubah jadi dokumen, gambar, audio, atau job video kalau model yang tersambung mendukung output itu.',
            'Akun yang sama menyimpan kredensial konektor, memori yang sinkron, catatan pemakaian, dan pengumuman dari operator. Antarmukanya tersedia dalam bahasa Indonesia dan Inggris.',
          ],
        },
      ],
      stackHeading: 'Cara kerjanya',
      stackRows: [
        ['Browser', 'Halaman Next.js menyimpan thread dan pengaturan di local storage. Service worker membuat aplikasi bisa dipasang dan menangani klik notifikasi.'],
        ['Server', 'Route handler di Vercel membaca vault terenkripsi, memanggil provider pilihanmu, dan menjaga API key tetap di luar respons klien.'],
        ['Database', 'Neon Postgres menyimpan akun, kredensial terenkripsi, memori, catatan pemakaian, pengumuman, dan state job. Neon Auth menangani login.'],
        ['Provider', 'Provider AI menerima prompt dan file yang kamu kirim. Syarat dan kebijakan data provider berlaku untuk permintaan itu.'],
      ],
      contactHeading: 'Pemilik dan kontak',
      contactBody: 'Neftis dikelola oleh pemilik repo Mcpecreative28/Neftis. Untuk permintaan admin, laporan keamanan, atau penghapusan data, kirim email ke:',
      email: 'ryoga9753@gmail.com',
      repoBody: 'Source code ada di repo GitHub publik.',
      repoNote: 'Belum ada lisensi open-source, jadi semua hak tetap ada pada pemelihara.',
      securityHeading: 'Keamanan',
      securityParagraphs: [
        'Kredensial provider dan konektor dienkripsi dengan AES-256-GCM memakai key yang disimpan di server. Route admin butuh allowlist email dari environment variable. Mutasi sensitif memeriksa origin dan memakai rate limit berbasis database, sementara respons membawa Content Security Policy dan header transport.',
        'Kontrol ini mengurangi risiko; tidak ada layanan yang mustahil ditembus. Operator deployment memegang server dan key enkripsinya, jadi tidak ada enkripsi end-to-end terhadap operator. Laporkan celah ke pemilik lewat email, bukan issue publik. Belum ada program bug bounty.',
      ],
      faqLink: 'Baca FAQ',
      galleryHeading: 'Isi ruang kerja',
      galleryBody: 'Empat cuplikan antarmuka dengan data contoh di setiap bagian.',
      galleryCaption: 'Cuplikan antarmuka memakai data contoh.',
    },
    faqPage: {
      metaTitle: 'FAQ Neftis — Chat AI, model, konektor, dan privasi',
      headline: 'Pertanyaan dan jawaban.',
      standfirst: 'Cara akun, key, pembuatan file, dan data bekerja di Neftis. Semua jawaban terbuka biar gampang dipindai.',
      galleryHeading: 'Ruang kerja dalam empat cuplikan',
      galleryBody: 'Contoh chat, pembuatan file, koneksi provider, dan tugas panjang sebelum kamu membuka aplikasi.',
      galleryCaption: 'Cuplikan antarmuka memakai data contoh.',
      groups: [
        {
          id: 'produk',
          heading: 'Produk',
          items: [
            { q: 'Neftis itu apa?', a: 'Ruang kerja AI di browser dengan chat, mode tugas, pembuatan dokumen dan media, memori, dan konektor MCP. Situsnya di neftis.vercel.app dan bisa dipasang ke layar utama ponsel.' },
            { q: 'Butuh laptop atau ponsel cepat?', a: 'Tidak butuh laptop. Neftis jalan di browser, termasuk browser ponsel. Thread panjang, file besar, dan job video memakai memori lebih banyak, dan rute gratis dibatasi.' },
            { q: 'Ada langganan?', a: 'Neftis tidak menarik langganan. Pemakaian provider diatur antara kamu dan provider yang key-nya kamu sambungkan. Repo-nya publik, dan kamu bisa menjalankan deployment sendiri kalau punya infrastrukturnya.' },
            { q: 'Ada berapa mode chat?', a: 'Ada 72 mode dalam 7 kelompok: tugas harian, kode, dokumen, belajar, visual, audio, dan otomasi. Mode mengubah instruksi yang dikirim ke model; ia tidak menambah kemampuan yang tidak dimiliki model.' },
            { q: 'Berapa koneksi yang bisa disimpan?', a: 'Maksimal 8 koneksi provider per akun. Picker provider berisi 60 preset, dan kamu juga bisa memasukkan base URL serta model ID sendiri.' },
          ],
        },
        {
          id: 'key',
          heading: 'Key dan provider',
          items: [
            { q: 'Neftis memberi API key gratis?', a: 'Tidak. Repo publik free-claude-code berisi daftar preset provider dan catatan setup; key tetap milikmu dan dibuat di masing-masing provider. Kalau operator deployment mengisi NEFTIS_FREE_LLM_* atau menjalankan gateway lokal yang bisa dijangkau, rute gratis bersama bisa aktif untuk semua pengguna.' },
            { q: 'Provider dan base URL apa yang didukung?', a: 'Endpoint OpenAI-compatible yang menyediakan chat completions, endpoint Anthropic Messages, dan endpoint Gemini. Neftis juga menyimpan base URL custom dan memeriksa kemampuan model dari metadata provider serta nama model. Label kemampuan bisa hasil inferensi, jadi cek konsol provider kalau outputnya penting.' },
            { q: 'Key disimpan bagaimana?', a: 'Kalau NEFTIS_CREDENTIAL_ENCRYPTION_KEY terpasang, key provider dan konektor dienkripsi dengan AES-256-GCM dan terikat ke user ID di Neon Postgres. Server mendekripsi key untuk permintaan dan tidak mengirim key tersimpan balik ke browser. Ini enkripsi di sisi server, bukan end-to-end: siapa pun yang menguasai deployment bisa mengakses key server dan database.' },
            { q: 'Kenapa model ditandai tidak didukung?', a: 'Neftis membaca metadata kalau provider menyediakannya, lalu menyimpulkan kemampuan dari nama model. Endpoint bisa memblokir model, key bisa tidak punya akses, atau model memang tidak mendukung gambar, audio, atau tools. Langkah verifikasi menampilkan respons provider kalau pengecekan gagal.' },
          ],
        },
        {
          id: 'output',
          heading: 'File dan media',
          items: [
            { q: 'Format dokumen apa saja?', a: 'PDF, DOCX, XLSX, PPTX, ODT, RTF, Markdown, TXT, HTML, CSV, TSV, JSON, XML, YAML, dan SVG. Dokumen dibuat dari balasan teks model yang dipilih, jadi model harus bisa mengembalikan struktur yang diminta.' },
            { q: 'Bisa membuat gambar, audio, dan video?', a: 'Bisa, kalau model dan provider yang tersambung mendukung output itu dan key-mu punya akses. Pembuatan gambar dan suara mengembalikan media di kartu; job video dibuat lalu dipoll lewat route generate yang sama. Model teks saja tidak bisa menghasilkan output ini.' },
            { q: 'Bisa membaca PDF dan gambar di chat?', a: 'Kamu bisa melampirkan teks, gambar, dan PDF. Apakah model membacanya tergantung kemampuan input: ada model yang menerima gambar, ada yang menerima dokumen, ada yang cuma teks.' },
          ],
        },
        {
          id: 'data',
          heading: 'Privasi dan keamanan',
          items: [
            { q: 'Data apa yang keluar dari browser?', a: 'Saat mengirim pesan, aplikasi mengirim prompt, isi lampiran yang dipilih, dan pengaturan model ke server Neftis. Server meneruskannya ke provider pilihanmu. Panggilan akun dan vault menuju Neon lewat server.' },
            { q: 'Percakapan disimpan di mana?', a: 'Thread dan sebagian besar preferensi ruang kerja tersimpan di local storage browser ini. Memori sinkron ke akun kalau database aktif. Menghapus data situs membuang thread lokal; data di server tidak ikut hilang.' },
            { q: 'Bisa menghapus data saya?', a: 'Belum ada tombol hapus akun mandiri. Kirim email ke pemilik dari alamat yang terdaftar di akunmu untuk meminta penghapusan data server. Thread lokal bisa dihapus dengan membersihkan data situs, dan koneksi provider tersimpan bisa dihapus di Pengaturan.' },
            { q: 'Pengumuman dan notifikasi bekerja bagaimana?', a: 'Pengumuman muncul di aplikasi untuk semua pengguna dan bisa berisi hadiah API key yang bisa diklaim dari operator. Notifikasi browser dimunculkan oleh aplikasi atau PWA yang sedang terbuka. Tidak ada push server, jadi notifikasi tidak masuk saat Neftis ditutup.' },
            { q: 'Cara melaporkan masalah keamanan?', a: 'Kirim email ke pemilik lewat alamat kontak. Jangan buka issue publik berisi detail celah. Sertakan halaman atau route yang terdampak, langkah reproduksi, dan data yang kamu duga terekspos. Belum ada program disclosure berbayar.' },
          ],
        },
      ],
      contactHeading: 'Masih buntu?',
      contactBody: 'Kirim detailnya ke pemilik. Email adalah jalur tercepat untuk urusan akun, penghapusan data, dan keamanan.',
      email: 'ryoga9753@gmail.com',
    },
  },
};

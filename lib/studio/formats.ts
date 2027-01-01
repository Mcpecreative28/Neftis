/** Formats offered by Studio. Shared by the client picker and the server prompt builder. */
export type StudioDocumentFormat = {
  id: string;
  label: string;
  ext: string;
  summary: string;
  mime: string;
  instruction: string;
};

const RICH_MARKDOWN = 'Use clean Markdown only: # title, ## sections, "-" bullets, numbered lists where useful, pipe tables, and **bold** sparingly. Do not use HTML or code fences. Aim for a complete, well-structured document of roughly 500-1800 words unless the request asks for another length.';

export const STUDIO_DOCUMENT_FORMATS: StudioDocumentFormat[] = [
  { id: 'pdf', label: 'PDF', ext: 'pdf', summary: 'Dokumen siap cetak', mime: 'application/pdf', instruction: RICH_MARKDOWN },
  { id: 'docx', label: 'Word', ext: 'docx', summary: 'Microsoft Word (.docx)', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', instruction: RICH_MARKDOWN },
  { id: 'xlsx', label: 'Excel', ext: 'xlsx', summary: 'Spreadsheet (.xlsx)', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', instruction: 'Return exactly one GitHub-flavored Markdown table with a header row and data rows. No prose, headings, or code fences. Keep within 30 columns and 200 rows. Write numbers as plain numbers (no currency symbols in numeric cells).' },
  { id: 'pptx', label: 'PowerPoint', ext: 'pptx', summary: 'Slide presentasi (.pptx)', mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', instruction: 'Return a slide outline as Markdown only. Start with "# Deck title" for the cover. Each slide begins with "## Slide title" followed by 3-6 short "-" bullets (or one concise paragraph). Produce 6-12 slides that flow logically. No code fences.' },
  { id: 'odt', label: 'OpenDocument', ext: 'odt', summary: 'LibreOffice Writer (.odt)', mime: 'application/vnd.oasis.opendocument.text', instruction: RICH_MARKDOWN },
  { id: 'rtf', label: 'RTF', ext: 'rtf', summary: 'Rich Text (.rtf)', mime: 'application/rtf', instruction: RICH_MARKDOWN },
  { id: 'md', label: 'Markdown', ext: 'md', summary: 'Catatan Markdown', mime: 'text/markdown', instruction: 'Return polished Markdown only, using headings, lists, tables and emphasis where helpful. No code fences around the whole document.' },
  { id: 'txt', label: 'Teks', ext: 'txt', summary: 'Plain text', mime: 'text/plain', instruction: 'Return plain text only with clear spacing. Put headings on their own line and use simple "-" bullets; no Markdown emphasis, tables or code fences.' },
  { id: 'html', label: 'HTML', ext: 'html', summary: 'Halaman HTML5 mandiri', mime: 'text/html', instruction: 'Return one complete standalone HTML5 document with embedded CSS in a <style> tag. No external assets, fonts, images, or JavaScript. Make it responsive, readable, and print-friendly.' },
  { id: 'csv', label: 'CSV', ext: 'csv', summary: 'Data tabel (.csv)', mime: 'text/csv', instruction: 'Return RFC 4180 CSV only. The first row is the header. Quote fields containing commas, quotes, or newlines. No fences, prose or headings.' },
  { id: 'tsv', label: 'TSV', ext: 'tsv', summary: 'Data tabel (.tsv)', mime: 'text/tab-separated-values', instruction: 'Return tab-separated values only. The first row is the header. Do not pad columns with spaces. No fences or prose.' },
  { id: 'json', label: 'JSON', ext: 'json', summary: 'Data terstruktur', mime: 'application/json', instruction: 'Return valid JSON only, without Markdown fences or commentary. Use clear, consistent keys and well-structured arrays/objects.' },
  { id: 'xml', label: 'XML', ext: 'xml', summary: 'Data XML', mime: 'application/xml', instruction: 'Return well-formed XML only with a sensible root element. No Markdown fences or commentary.' },
  { id: 'yaml', label: 'YAML', ext: 'yaml', summary: 'Konfigurasi YAML', mime: 'application/yaml', instruction: 'Return valid YAML only with consistent indentation. No Markdown fences or commentary.' },
  { id: 'svg', label: 'SVG', ext: 'svg', summary: 'Vektor standar', mime: 'image/svg+xml', instruction: 'Return a complete standalone SVG document only, with viewBox set, clear shapes, text and colors. No HTML wrapper, Markdown fences or commentary.' },
];

export function documentFormat(id: string): StudioDocumentFormat | undefined {
  return STUDIO_DOCUMENT_FORMATS.find((format) => format.id === id || format.ext === id);
}

/** Maps a speech response format to the filename extension and MIME type. */
export const SPEECH_FORMATS = [
  { id: 'mp3', label: 'MP3', mime: 'audio/mpeg' },
  { id: 'wav', label: 'WAV', mime: 'audio/wav' },
  { id: 'opus', label: 'Opus', mime: 'audio/ogg' },
] as const;
export type SpeechFormat = typeof SPEECH_FORMATS[number]['id'];

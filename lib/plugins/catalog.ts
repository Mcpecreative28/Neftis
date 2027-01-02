/** Client-safe catalog of built-in tools. Runtime execution lives in lib/ai/plugins.ts. */
export type BuiltinPluginDefinition = {
  id: string;
  icon: string;
  name: string;
  detail: string;
  category: 'Utility' | 'Developer';
};

export const BUILTIN_PLUGINS: BuiltinPluginDefinition[] = [
    { id: 'calculator', name: 'Calculator', detail: 'Arithmetic, percentages and powers', icon: 'calculator', category: 'Utility' },
    { id: 'datetime', name: 'Date & time', detail: 'Current time and timezone conversion', icon: 'clock', category: 'Utility' },
    { id: 'json', name: 'JSON formatter', detail: 'Validate and format JSON data', icon: 'braces', category: 'Developer' },
    { id: 'text', name: 'Text statistics', detail: 'Words, characters, lines and sentences', icon: 'list', category: 'Utility' },
    { id: 'unit', name: 'Unit converter', detail: 'Length, mass and temperature', icon: 'calculator', category: 'Utility' },
    { id: 'base64', name: 'Base64', detail: 'Encode and decode UTF-8 text', icon: 'code', category: 'Developer' },
    { id: 'url', name: 'URL inspector', detail: 'Inspect URL parts without a network request', icon: 'network', category: 'Developer' },
    { id: 'hash', name: 'SHA-256', detail: 'Create a cryptographic digest', icon: 'lock', category: 'Developer' },
    { id: 'color', name: 'Color inspector', detail: 'Convert HEX, RGB and HSL values', icon: 'palette', category: 'Utility' },
    { id: 'uuid', name: 'UUID generator', detail: 'Generate secure UUID v4 identifiers', icon: 'key', category: 'Developer' },
    { id: 'slug', name: 'Slug generator', detail: 'Create URL-friendly text identifiers', icon: 'external-link', category: 'Developer' },
    { id: 'timestamp', name: 'Timestamp converter', detail: 'Convert ISO dates and Unix timestamps', icon: 'clock', category: 'Utility' },
    { id: 'random', name: 'Secure random integer', detail: 'Generate an unbiased integer in a range', icon: 'spark', category: 'Utility' },
    { id: 'text_case', name: 'Text case converter', detail: 'Uppercase, lowercase, title, snake and kebab case', icon: 'format', category: 'Utility' },
    { id: 'url_encode', name: 'URL encoder', detail: 'Encode and decode URL components', icon: 'external-link', category: 'Developer' },
    { id: 'html_escape', name: 'HTML escape', detail: 'Escape markup-sensitive characters', icon: 'code', category: 'Developer' },
    { id: 'date_diff', name: 'Date difference', detail: 'Calculate elapsed time between dates', icon: 'clock', category: 'Utility' },
    { id: 'number_format', name: 'Number formatter', detail: 'Locale-aware decimal, percent and currency output', icon: 'calculator', category: 'Utility' },
    { id: 'list_sort', name: 'List sorter', detail: 'Sort up to 500 text items', icon: 'list', category: 'Utility' },
    { id: 'markdown_outline', name: 'Markdown outline', detail: 'Extract document headings and hierarchy', icon: 'doc', category: 'Developer' },
    { id: 'color_contrast', name: 'WCAG contrast checker', detail: 'Check text contrast against accessibility thresholds', icon: 'eye', category: 'Utility' },
  ];

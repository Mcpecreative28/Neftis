import type { Toast } from './ui';

type Translate = (key: string) => string;

export function useChatMessageActions(toast: (message: string) => void, t: Translate) {
  const copy = (value: string) => {
    navigator.clipboard?.writeText(value)?.then(() => toast(t('copied'))).catch(() => {});
  };

  const saveMarkdown = (value: string) => {
    const url = URL.createObjectURL(new Blob([value], { type: 'text/markdown' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'neftis-reply.md';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return { copy, saveMarkdown };
}

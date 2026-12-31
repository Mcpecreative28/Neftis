'use client';

import { useState } from 'react';
import { MAX_TOTAL, fromDoc, fromImage, fromVideo, type Att } from './files';
import type { T } from './i18n';

export function useChatAttachments(t: T) {
  const [attachments, setAttachments] = useState<Att[]>([]);
  const [attachmentError, setAttachmentError] = useState('');
  const [reading, setReading] = useState(false);

  const addFiles = async (files: File[]) => {
    if (files.length === 0) return;
    setAttachmentError('');
    setReading(true);
    try {
      const incoming: Att[] = [];
      for (const file of files.slice(0, 8)) {
        if (file.type.startsWith('image/')) incoming.push(await fromImage(file));
        else if (file.type.startsWith('video/')) incoming.push(...(await fromVideo(file)));
        else incoming.push(await fromDoc(file));
      }
      const all = [...attachments, ...incoming];
      if (all.reduce((total, attachment) => total + attachment.size, 0) > MAX_TOTAL) {
        setAttachmentError(t('tooBig'));
      } else {
        setAttachments(all);
      }
    } catch (error) {
      setAttachmentError(error instanceof Error ? error.message : t('failed'));
    } finally {
      setReading(false);
    }
  };

  const removeAttachment = (id: string) => {
    setAttachments((current) => current.filter((attachment) => attachment.id !== id));
  };

  const clearAttachments = () => {
    setAttachments([]);
    setAttachmentError('');
  };

  return {
    attachments,
    setAttachments,
    attachmentError,
    reading,
    addFiles,
    removeAttachment,
    clearAttachments,
  };
}

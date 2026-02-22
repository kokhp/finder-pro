'use client';

import { useEffect, useMemo, useState } from 'react';
import { FileEntry } from '@/types/file';
import { FileIcon } from './FileIcon';
import { X, ChevronLeft, ChevronRight, Download } from 'lucide-react';

interface FilePreviewProps {
  entries: FileEntry[];
  currentId: string | null;
  onClose: () => void;
  onChange: (id: string) => void;
}

export function FilePreview({ entries, currentId, onClose, onChange }: FilePreviewProps) {
  const [textContent, setTextContent] = useState<string>('');

  const currentIndex = useMemo(() => entries.findIndex((entry) => entry.id === currentId), [entries, currentId]);
  const entry = currentIndex >= 0 ? entries[currentIndex] : null;

  useEffect(() => {
    if (!entry) return;
    const type = entry.mime_type || '';
    if (type.startsWith('text/') || type.includes('json') || type.includes('xml')) {
      fetch(`/api/app/download/${entry.id}`)
        .then((res) => res.text())
        .then(setTextContent)
        .catch(() => setTextContent('Unable to load preview'));
    } else {
      setTextContent('');
    }
  }, [entry]);

  useEffect(() => {
    if (!entry) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowLeft' && currentIndex > 0) onChange(entries[currentIndex - 1].id);
      if (event.key === 'ArrowRight' && currentIndex < entries.length - 1) onChange(entries[currentIndex + 1].id);
      if (event.key.toLowerCase() === 'd') window.location.href = `/api/app/download/${entry.id}`;
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [entry, currentIndex, entries, onChange, onClose]);

  if (!entry) return null;

  const type = entry.mime_type || '';

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/80 backdrop-blur-sm text-white">
      <div className="flex items-center justify-between p-4">
        <div>
          <h2 className="text-lg font-semibold">{entry.name}</h2>
          <p className="text-xs text-white/70">{entry.mime_type || 'Unknown type'}</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => window.location.href = `/api/app/download/${entry.id}`} className="rounded-md bg-white/10 px-3 py-2 text-sm">
            <Download className="mr-2 inline-block h-4 w-4" />
            Download
          </button>
          <button onClick={onClose} className="rounded-md p-2 hover:bg-white/10">
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="flex flex-1 items-center justify-center p-6">
        {type.startsWith('image/') && (
          <img src={`/api/app/download/${entry.id}`} alt={entry.name} className="max-h-full max-w-full object-contain" />
        )}
        {(type.startsWith('text/') || type.includes('json') || type.includes('xml')) && (
          <pre className="max-h-full w-full overflow-auto rounded-lg bg-white/5 p-4 text-sm">{textContent}</pre>
        )}
        {type === 'application/pdf' && (
          <iframe src={`/api/app/download/${entry.id}`} className="h-full w-full rounded-lg bg-white" />
        )}
        {type.startsWith('video/') && (
          <video src={`/api/app/download/${entry.id}`} controls className="max-h-full w-full" />
        )}
        {type.startsWith('audio/') && (
          <audio src={`/api/app/download/${entry.id}`} controls className="w-full" />
        )}
        {!type.startsWith('image/') && !type.startsWith('text/') && !type.includes('json') && !type.includes('xml') && type !== 'application/pdf' && !type.startsWith('video/') && !type.startsWith('audio/') && (
          <div className="flex flex-col items-center gap-4">
            <FileIcon entryType={entry.entry_type} mimeType={entry.mime_type} className="h-10 w-10 text-white" />
            <button
              onClick={() => window.location.href = `/api/app/download/${entry.id}`}
              className="rounded-md bg-white/10 px-4 py-2 text-sm"
            >
              Download to view
            </button>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between p-4">
        <button
          onClick={() => currentIndex > 0 && onChange(entries[currentIndex - 1].id)}
          disabled={currentIndex <= 0}
          className="rounded-md p-2 hover:bg-white/10 disabled:opacity-40"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          onClick={() => currentIndex < entries.length - 1 && onChange(entries[currentIndex + 1].id)}
          disabled={currentIndex >= entries.length - 1}
          className="rounded-md p-2 hover:bg-white/10 disabled:opacity-40"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

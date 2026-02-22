'use client';

import { useEffect, useState } from 'react';
import { listBookmarks } from '@/app/app/actions';
import { Bookmark } from '@/types/file';
import { FileIcon } from './FileIcon';

interface BookmarkPanelProps {
  open: boolean;
  onNavigate: (id: string | null) => void;
}

export function BookmarkPanel({ open, onNavigate }: BookmarkPanelProps) {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);

  useEffect(() => {
    if (!open) return;
    listBookmarks().then(setBookmarks);
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed right-4 top-20 z-40 w-72 rounded-xl border border-gray-200 bg-white p-4 shadow-lg">
      <h3 className="text-sm font-semibold text-gray-900">Bookmarks</h3>
      {bookmarks.length === 0 ? (
        <p className="mt-3 text-sm text-gray-500">No bookmarks yet.</p>
      ) : (
        <div className="mt-3 space-y-2">
          {bookmarks.map((bookmark) => (
            <button
              key={bookmark.id}
              onClick={() => onNavigate(bookmark.entry.id)}
              className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-gray-50"
              draggable
            >
              <FileIcon entryType={bookmark.entry.entry_type} mimeType={bookmark.entry.mime_type} />
              <span className="truncate">{bookmark.entry.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

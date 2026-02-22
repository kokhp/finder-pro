'use client';

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { FileEntry } from '@/types/file';
import { Download, Edit3, FolderOpen, MoveRight, Copy, Bookmark, Tag, Trash2 } from 'lucide-react';

interface FileContextMenuProps {
  entry: FileEntry | null;
  position: { x: number; y: number } | null;
  onClose: () => void;
  actions: {
    onOpen: () => void;
    onDownload: () => void;
    onRename: () => void;
    onMove: () => void;
    onDuplicate: () => void;
    onBookmark: () => void;
    onTag: () => void;
    onDelete: () => void;
  };
}

export function FileContextMenu({ entry, position, onClose, actions }: FileContextMenuProps) {
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    function handleClick(event: MouseEvent) {
      const target = event.target as HTMLElement;
      if (!target.closest('[data-context-menu]')) onClose();
    }
    document.addEventListener('keydown', handleKey);
    document.addEventListener('click', handleClick);
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.removeEventListener('click', handleClick);
    };
  }, [onClose]);

  if (!entry || !position) return null;

  return createPortal(
    <div
      data-context-menu
      className="fixed z-50 w-48 rounded-lg border border-gray-200 bg-white p-2 shadow-lg"
      style={{ top: position.y, left: position.x }}
    >
      <button className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-gray-50" onClick={actions.onOpen}>
        <FolderOpen className="h-4 w-4" />
        Open
      </button>
      <button className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-gray-50" onClick={actions.onDownload}>
        <Download className="h-4 w-4" />
        Download
      </button>
      <button className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-gray-50" onClick={actions.onRename}>
        <Edit3 className="h-4 w-4" />
        Rename
      </button>
      <button className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-gray-50" onClick={actions.onMove}>
        <MoveRight className="h-4 w-4" />
        Move
      </button>
      <button className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-gray-50" onClick={actions.onDuplicate}>
        <Copy className="h-4 w-4" />
        Duplicate
      </button>
      <button className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-gray-50" onClick={actions.onBookmark}>
        <Bookmark className="h-4 w-4" />
        Bookmark
      </button>
      <button className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-gray-50" onClick={actions.onTag}>
        <Tag className="h-4 w-4" />
        Tag
      </button>
      <button className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm text-red-600 hover:bg-red-50" onClick={actions.onDelete}>
        <Trash2 className="h-4 w-4" />
        Delete
      </button>
    </div>,
    document.body
  );
}

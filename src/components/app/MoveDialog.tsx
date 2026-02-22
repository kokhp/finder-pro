'use client';

import { useEffect, useState } from 'react';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Breadcrumbs } from './Breadcrumbs';
import { FileIcon } from './FileIcon';
import { FileEntry } from '@/types/file';
import { getFolderPath, listEntries, moveEntries } from '@/app/app/actions';

interface MoveDialogProps {
  open: boolean;
  onClose: () => void;
  entryIds: string[];
  currentFolderId: string | null;
}

export function MoveDialog({ open, onClose, entryIds }: MoveDialogProps) {
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [folders, setFolders] = useState<FileEntry[]>([]);
  const [path, setPath] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadFolders = async (folderId: string | null) => {
    setLoading(true);
    try {
      const [items, breadcrumb] = await Promise.all([
        listEntries(folderId),
        getFolderPath(folderId),
      ]);
      setFolders(items.filter((entry) => entry.entry_type === 'folder'));
      setPath(breadcrumb);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      setCurrentId(null);
      setError('');
      loadFolders(null);
    }
  }, [open]);

  const handleNavigate = (id: string | null) => {
    setCurrentId(id);
    loadFolders(id);
  };

  const handleMove = async () => {
    setError('');
    try {
      await moveEntries(entryIds, currentId);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to move');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Move to folder" className="max-w-lg">
      <div className="space-y-4">
        <Breadcrumbs path={path} onNavigate={handleNavigate} />
        <div className="max-h-64 overflow-y-auto rounded-md border border-gray-200">
          {loading && <div className="p-4 text-sm text-gray-500">Loading...</div>}
          {!loading && folders.length === 0 && (
            <div className="p-4 text-sm text-gray-500">No folders here.</div>
          )}
          {!loading && folders.map((folder) => (
            <button
              key={folder.id}
              onClick={() => handleNavigate(folder.id)}
              className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-gray-50"
            >
              <FileIcon entryType="folder" mimeType={null} />
              {folder.name}
            </button>
          ))}
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={handleMove}>Move here</Button>
        </div>
      </div>
    </Modal>
  );
}

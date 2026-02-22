'use client';

import { useEffect, useRef, useState } from 'react';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FileEntry } from '@/types/file';
import { renameEntry } from '@/app/app/actions';

interface RenameDialogProps {
  open: boolean;
  onClose: () => void;
  entry: FileEntry | null;
}

function selectNameWithoutExtension(input: HTMLInputElement, name: string) {
  const lastDot = name.lastIndexOf('.');
  if (lastDot > 0) {
    input.setSelectionRange(0, lastDot);
  } else {
    input.select();
  }
}

export function RenameDialog({ open, onClose, entry }: RenameDialogProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open && entry) {
      setName(entry.name);
      setError('');
      setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.focus();
          selectNameWithoutExtension(inputRef.current, entry.name);
        }
      }, 50);
    }
  }, [open, entry]);

  const handleRename = async () => {
    if (!entry) return;
    setError('');
    setLoading(true);
    try {
      await renameEntry(entry.id, name);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to rename');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Rename">
      <div className="space-y-4">
        <Input
          ref={inputRef}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={handleRename} disabled={loading}>Rename</Button>
        </div>
      </div>
    </Modal>
  );
}

'use client';

import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { FileEntry } from '@/types/file';

interface DeleteConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  entries: FileEntry[];
  onConfirm: () => void;
}

export function DeleteConfirmDialog({ open, onClose, entries, onConfirm }: DeleteConfirmDialogProps) {
  const count = entries.length;
  return (
    <Modal open={open} onClose={onClose} title="Delete items">
      <div className="space-y-4">
        <p className="text-sm text-gray-600">Delete {count} item{count === 1 ? '' : 's'}? This cannot be undone.</p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant="danger" onClick={onConfirm}>Delete</Button>
        </div>
      </div>
    </Modal>
  );
}

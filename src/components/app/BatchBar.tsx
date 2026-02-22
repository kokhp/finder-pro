'use client';

import { Button } from '@/components/ui/button';
import { Tag, Trash2, MoveRight, Edit3, X } from 'lucide-react';

interface BatchBarProps {
  selectedCount: number;
  onMove: () => void;
  onDelete: () => void;
  onTag: () => void;
  onBatchRename: () => void;
  onClear: () => void;
}

export function BatchBar({ selectedCount, onMove, onDelete, onTag, onBatchRename, onClear }: BatchBarProps) {
  if (selectedCount === 0) return null;

  return (
    <div className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 rounded-xl border border-gray-200 bg-white p-3 shadow-lg animate-slide-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm font-medium text-gray-700">{selectedCount} selected</span>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" onClick={onMove}>
            <MoveRight className="mr-2 h-4 w-4" />
            Move
          </Button>
          <Button size="sm" variant="secondary" onClick={onBatchRename}>
            <Edit3 className="mr-2 h-4 w-4" />
            Rename
          </Button>
          <Button size="sm" variant="secondary" onClick={onTag}>
            <Tag className="mr-2 h-4 w-4" />
            Tag
          </Button>
          <Button size="sm" variant="danger" onClick={onDelete}>
            <Trash2 className="mr-2 h-4 w-4" />
            Delete
          </Button>
          <Button size="sm" variant="ghost" onClick={onClear}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

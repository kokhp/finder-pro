'use client';

import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TagChipProps {
  tag: { id: string; name: string; color: string };
  onRemove?: (id: string) => void;
  onClick?: (id: string) => void;
  size?: 'sm' | 'md';
}

export function TagChip({ tag, onRemove, onClick, size = 'sm' }: TagChipProps) {
  const base = size === 'sm' ? 'text-xs px-2 py-0.5' : 'text-sm px-3 py-1';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border border-gray-200 bg-white text-gray-700',
        base,
        onClick && 'cursor-pointer hover:border-gray-300'
      )}
      onClick={() => onClick?.(tag.id)}
    >
      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: tag.color }} />
      {tag.name}
      {onRemove && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRemove(tag.id);
          }}
          className="text-gray-400 hover:text-gray-600"
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </span>
  );
}

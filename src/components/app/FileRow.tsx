'use client';

import { FileEntry } from '@/types/file';
import { FileIcon } from './FileIcon';
import { TagChip } from './TagChip';
import { formatRelativeTime } from '@/lib/utils';

function formatSize(bytes?: number | null): string {
  if (!bytes) return '-';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let size = bytes;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit += 1;
  }
  return `${size.toFixed(size >= 10 || unit === 0 ? 0 : 1)} ${units[unit]}`;
}

interface FileRowProps {
  entry: FileEntry;
  selected: boolean;
  onSelect: (e: React.MouseEvent) => void;
  onOpen: () => void;
  onContextMenu: (e: React.MouseEvent) => void;
  onDragStart: (e: React.DragEvent) => void;
}

export function FileRow({ entry, selected, onSelect, onOpen, onContextMenu, onDragStart }: FileRowProps) {
  return (
    <tr
      className={selected ? 'bg-blue-50' : undefined}
      onClick={onSelect}
      onDoubleClick={onOpen}
      onContextMenu={onContextMenu}
      draggable
      onDragStart={onDragStart}
    >
      <td className="px-3 py-3">
        <input type="checkbox" checked={selected} readOnly className="h-4 w-4" />
      </td>
      <td className="px-3 py-3">
        <div className="flex items-center gap-3">
          <FileIcon entryType={entry.entry_type} mimeType={entry.mime_type} />
          <div>
            <div className="text-sm font-medium text-gray-900">{entry.name}</div>
            {entry.tags && entry.tags.length > 0 && (
              <div className="mt-1 flex flex-wrap gap-1">
                {entry.tags.map((tag) => (
                  <TagChip key={tag.id} tag={tag} />
                ))}
              </div>
            )}
          </div>
        </div>
      </td>
      <td className="px-3 py-3 text-sm text-gray-500">{entry.entry_type === 'folder' ? '-' : formatSize(entry.size)}</td>
      <td className="px-3 py-3 text-sm text-gray-500">{formatRelativeTime(entry.updated_at)}</td>
    </tr>
  );
}

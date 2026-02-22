'use client';

import { useMemo, useState } from 'react';
import { FileEntry } from '@/types/file';
import { FileRow } from './FileRow';
import { EmptyState } from '@/components/ui/empty-state';
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { FileSearch } from 'lucide-react';

interface FileListProps {
  entries: FileEntry[];
  selectedIds: string[];
  onSelect: (entry: FileEntry, index: number, e: React.MouseEvent) => void;
  onSelectAll: () => void;
  onOpen: (entry: FileEntry) => void;
  onContextMenu: (entry: FileEntry, e: React.MouseEvent) => void;
  onDragStart: (entry: FileEntry, e: React.DragEvent) => void;
  loading?: boolean;
}

type SortKey = 'name' | 'size' | 'updated_at';

export function FileList({ entries, selectedIds, onSelect, onSelectAll, onOpen, onContextMenu, onDragStart, loading }: FileListProps) {
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const sorted = useMemo(() => {
    const list = [...entries];
    list.sort((a, b) => {
      const folderOrder = (a.entry_type === 'folder' ? 0 : 1) - (b.entry_type === 'folder' ? 0 : 1);
      if (folderOrder !== 0) return folderOrder;

      const dir = sortDir === 'asc' ? 1 : -1;
      if (sortKey === 'name') return a.name.localeCompare(b.name) * dir;
      if (sortKey === 'size') return ((a.size || 0) - (b.size || 0)) * dir;
      return (new Date(a.updated_at).getTime() - new Date(b.updated_at).getTime()) * dir;
    });
    return list;
  }, [entries, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  }

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <EmptyState
        icon={<FileSearch className="h-6 w-6" />}
        title="No files yet"
        description="Upload files or create a folder to get started."
      />
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-10">
            <input
              type="checkbox"
              checked={selectedIds.length === entries.length && entries.length > 0}
              onChange={onSelectAll}
              className="h-4 w-4"
            />
          </TableHead>
          <TableHead className="cursor-pointer" onClick={() => toggleSort('name')}>Name</TableHead>
          <TableHead className="cursor-pointer" onClick={() => toggleSort('size')}>Size</TableHead>
          <TableHead className="cursor-pointer" onClick={() => toggleSort('updated_at')}>Modified</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {sorted.map((entry, index) => (
          <FileRow
            key={entry.id}
            entry={entry}
            selected={selectedIds.includes(entry.id)}
            onSelect={(e) => onSelect(entry, index, e)}
            onOpen={() => onOpen(entry)}
            onContextMenu={(e) => onContextMenu(entry, e)}
            onDragStart={(e) => onDragStart(entry, e)}
          />
        ))}
      </TableBody>
    </Table>
  );
}

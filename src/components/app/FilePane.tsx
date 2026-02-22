'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Breadcrumbs } from './Breadcrumbs';
import { FileList } from './FileList';
import { BatchBar } from './BatchBar';
import { FileEntry } from '@/types/file';
import { getFolderPath, listEntries, listEntriesByTag, moveEntries, searchEntries } from '@/app/app/actions';
import { FolderPlus, Upload, Search } from 'lucide-react';

interface FilePaneProps {
  paneId: string;
  active: boolean;
  refreshToken: number;
  tagFilterId?: string | null;
  externalFolderId?: string | null;
  onActivate: () => void;
  onRequestNewFolder: (parentId: string | null) => void;
  onRequestRename: (entry: FileEntry) => void;
  onRequestDelete: (entries: FileEntry[]) => void;
  onRequestMove: (entryIds: string[], currentFolderId: string | null) => void;
  onRequestBatchRename: (entries: FileEntry[]) => void;
  onRequestTag: (entryIds: string[]) => void;
  onRequestPreview: (entry: FileEntry, entries: FileEntry[]) => void;
  onRequestContextMenu: (entry: FileEntry, position: { x: number; y: number }, paneId: string) => void;
  onRequestDownload: (entry: FileEntry) => void;
  onRequestDuplicate: (entry: FileEntry) => void;
  onRequestToggleBookmark: (entry: FileEntry) => void;
  onRefresh: () => void;
  onFolderChange?: (paneId: string, folderId: string | null) => void;
}

export function FilePane({
  paneId,
  active,
  refreshToken,
  tagFilterId,
  externalFolderId,
  onActivate,
  onRequestNewFolder,
  onRequestRename,
  onRequestDelete,
  onRequestMove,
  onRequestBatchRename,
  onRequestTag,
  onRequestPreview,
  onRequestContextMenu,
  onRequestDownload,
  onRequestDuplicate,
  onRequestToggleBookmark,
  onRefresh,
  onFolderChange,
}: FilePaneProps) {
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [entries, setEntries] = useState<FileEntry[]>([]);
  const [path, setPath] = useState<{ id: string; name: string }[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const selectionAnchor = useRef<number | null>(null);
  const paneRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const selectedEntries = useMemo(
    () => entries.filter((entry) => selectedIds.includes(entry.id)),
    [entries, selectedIds]
  );

  const loadEntries = useCallback(async () => {
    setLoading(true);
    try {
      const itemsPromise = searchQuery
        ? searchEntries(searchQuery)
        : tagFilterId
        ? listEntriesByTag(tagFilterId)
        : listEntries(currentFolderId);
      const breadcrumbPromise = tagFilterId ? Promise.resolve([]) : getFolderPath(currentFolderId);
      const [items, breadcrumb] = await Promise.all([itemsPromise, breadcrumbPromise]);
      setEntries(items);
      setPath(breadcrumb);
      setSelectedIds([]);
    } finally {
      setLoading(false);
    }
  }, [currentFolderId, searchQuery, tagFilterId]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries, refreshToken]);

  useEffect(() => {
    if (active) paneRef.current?.focus();
  }, [active]);

  useEffect(() => {
    if (externalFolderId !== undefined) {
      setCurrentFolderId(externalFolderId);
    }
  }, [externalFolderId]);

  const handleNavigate = (id: string | null) => {
    setCurrentFolderId(id);
    onFolderChange?.(paneId, id);
  };

  const handleOpen = (entry: FileEntry) => {
    if (entry.entry_type === 'folder') {
      handleNavigate(entry.id);
    } else {
      onRequestPreview(entry, entries.filter((e) => e.entry_type === 'file'));
    }
  };

  const handleSelect = (entry: FileEntry, index: number, e: React.MouseEvent) => {
    onActivate();
    if (e.shiftKey && selectionAnchor.current !== null) {
      const start = Math.min(selectionAnchor.current, index);
      const end = Math.max(selectionAnchor.current, index);
      const range = entries.slice(start, end + 1).map((item) => item.id);
      setSelectedIds(range);
      return;
    }

    if (e.metaKey || e.ctrlKey) {
      setSelectedIds((prev) =>
        prev.includes(entry.id) ? prev.filter((id) => id !== entry.id) : [...prev, entry.id]
      );
      selectionAnchor.current = index;
      return;
    }

    setSelectedIds([entry.id]);
    selectionAnchor.current = index;
  };

  const handleSelectAll = () => {
    if (selectedIds.length === entries.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(entries.map((entry) => entry.id));
    }
  };

  const handleContextMenu = (entry: FileEntry, e: React.MouseEvent) => {
    e.preventDefault();
    onActivate();
    if (!selectedIds.includes(entry.id)) setSelectedIds([entry.id]);
    onRequestContextMenu(entry, { x: e.clientX, y: e.clientY }, paneId);
  };

  const handleUpload = async (files: FileList | File[]) => {
    const list = Array.from(files);
    for (const file of list) {
      const form = new FormData();
      form.append('file', file);
      if (currentFolderId) form.append('parentId', currentFolderId);
      await fetch('/api/app/upload', { method: 'POST', body: form });
    }
    await loadEntries();
  };

  const handleDrop = async (event: React.DragEvent) => {
    event.preventDefault();
    const entriesData = event.dataTransfer.getData('finderpro-entries');
    const fromPane = event.dataTransfer.getData('finderpro-pane');
    if (entriesData && fromPane && fromPane !== paneId) {
      const ids = JSON.parse(entriesData) as string[];
      await moveEntries(ids, currentFolderId);
      onRefresh();
      return;
    }
    if (event.dataTransfer?.files?.length) {
      await handleUpload(event.dataTransfer.files);
    }
  };

  const handleDragStart = (entry: FileEntry, event: React.DragEvent) => {
    const ids = selectedIds.includes(entry.id) ? selectedIds : [entry.id];
    event.dataTransfer.setData('finderpro-entries', JSON.stringify(ids));
    event.dataTransfer.setData('finderpro-pane', paneId);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'a' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      handleSelectAll();
    }
    if (event.key === 'Delete') {
      event.preventDefault();
      if (selectedEntries.length > 0) onRequestDelete(selectedEntries);
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      if (selectedEntries[0]) handleOpen(selectedEntries[0]);
    }
    if (event.key === 'Backspace') {
      event.preventDefault();
      if (path.length > 1) {
        const parent = path[path.length - 2];
        handleNavigate(parent.id);
      } else if (path.length === 1) {
        handleNavigate(null);
      }
    }
  };

  return (
    <div
      ref={paneRef}
      tabIndex={0}
      onClick={onActivate}
      onKeyDown={handleKeyDown}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
      className={`flex h-full flex-col gap-4 rounded-lg border border-gray-200 bg-white p-4 outline-none ${
        active ? 'ring-2 ring-brand-500/20' : ''
      }`}
    >
      <div className="flex items-center justify-between">
        <Breadcrumbs path={path} onNavigate={handleNavigate} />
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search files"
              className="pl-8"
            />
          </div>
          <Button
            variant="secondary"
            onClick={() => onRequestNewFolder(currentFolderId)}
            className="hidden sm:inline-flex"
          >
            <FolderPlus className="mr-2 h-4 w-4" />
            New Folder
          </Button>
          <Button onClick={() => fileInputRef.current?.click()} className="hidden sm:inline-flex">
            <Upload className="mr-2 h-4 w-4" />
            Upload
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files) handleUpload(e.target.files);
              e.currentTarget.value = '';
            }}
          />
        </div>
      </div>

      <FileList
        entries={entries}
        selectedIds={selectedIds}
        onSelect={handleSelect}
        onSelectAll={handleSelectAll}
        onOpen={handleOpen}
        onContextMenu={handleContextMenu}
        onDragStart={handleDragStart}
        loading={loading}
      />

      <div className="text-xs text-gray-500">
        {selectedIds.length > 0 ? `${selectedIds.length} selected` : `${entries.length} items`}
      </div>

      <BatchBar
        selectedCount={selectedIds.length}
        onMove={() => onRequestMove(selectedIds, currentFolderId)}
        onDelete={() => onRequestDelete(selectedEntries)}
        onTag={() => onRequestTag(selectedIds)}
        onBatchRename={() => onRequestBatchRename(selectedEntries)}
        onClear={() => setSelectedIds([])}
      />
    </div>
  );
}

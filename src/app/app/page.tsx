'use client';

import { useEffect, useState } from 'react';
import { FilePane } from '@/components/app/FilePane';
import { FileContextMenu } from '@/components/app/FileContextMenu';
import { NewFolderDialog } from '@/components/app/NewFolderDialog';
import { RenameDialog } from '@/components/app/RenameDialog';
import { DeleteConfirmDialog } from '@/components/app/DeleteConfirmDialog';
import { MoveDialog } from '@/components/app/MoveDialog';
import { BatchRenameDialog } from '@/components/app/BatchRenameDialog';
import { TagAssignDialog } from '@/components/app/TagAssignDialog';
import { BookmarkPanel } from '@/components/app/BookmarkPanel';
import { FilePreview } from '@/components/app/FilePreview';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { deleteEntries, duplicateEntry, listBookmarks, listTags, toggleBookmark } from '@/app/app/actions';
import { FileEntry, Tag, Bookmark } from '@/types/file';
import { Columns, Bookmark as BookmarkIcon } from 'lucide-react';
import { FileBrowserProvider } from '@/components/app/FileBrowserContext';

export default function AppPage() {
  const [splitView, setSplitView] = useState(true);
  const [activePane, setActivePane] = useState<'left' | 'right'>('left');
  const [refreshToken, setRefreshToken] = useState(0);
  const [paneFolders, setPaneFolders] = useState<{ left: string | null; right: string | null }>({ left: null, right: null });
  const [showBookmarks, setShowBookmarks] = useState(false);
  const [tagFilterId, setTagFilterId] = useState<string | null>(null);
  const [tags, setTags] = useState<Tag[]>([]);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);

  const [newFolderParentId, setNewFolderParentId] = useState<string | null>(null);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [renameEntry, setRenameEntry] = useState<FileEntry | null>(null);
  const [deleteList, setDeleteList] = useState<FileEntry[]>([]);
  const [moveEntryIds, setMoveEntryIds] = useState<string[]>([]);
  const [batchRenameEntries, setBatchRenameEntries] = useState<FileEntry[]>([]);
  const [tagAssignEntryIds, setTagAssignEntryIds] = useState<string[]>([]);
  const [previewState, setPreviewState] = useState<{ entries: FileEntry[]; currentId: string } | null>(null);

  const [contextMenu, setContextMenu] = useState<{ entry: FileEntry; position: { x: number; y: number }; paneId: 'left' | 'right' } | null>(null);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) setSplitView(false);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    listTags().then(setTags);
    listBookmarks().then(setBookmarks);
  }, [refreshToken]);

  const refresh = () => setRefreshToken((t) => t + 1);

  const handleDeleteConfirm = async () => {
    await deleteEntries(deleteList.map((entry) => entry.id));
    setDeleteList([]);
    refresh();
  };

  const handleDuplicate = async (entry: FileEntry) => {
    await duplicateEntry(entry.id);
    refresh();
  };

  const handleToggleBookmark = async (entry: FileEntry) => {
    await toggleBookmark(entry.id);
    refresh();
  };

  const tagOptions = [{ value: '', label: 'All Tags' }, ...tags.map((tag) => ({ value: tag.id, label: tag.name }))];

  return (
    <FileBrowserProvider tags={tags} bookmarks={bookmarks} refresh={refresh}>
      <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={() => setSplitView((v) => !v)}>
            <Columns className="mr-2 h-4 w-4" />
            Split View
          </Button>
          <Button variant="secondary" onClick={() => setShowBookmarks((v) => !v)}>
            <BookmarkIcon className="mr-2 h-4 w-4" />
            Bookmarks
          </Button>
        </div>
        <div className="w-full max-w-xs">
          <Select
            options={tagOptions}
            value={tagFilterId || ''}
            onChange={(e) => setTagFilterId(e.target.value || null)}
          />
        </div>
      </header>

      <div className={`grid gap-4 ${splitView ? 'md:grid-cols-2' : 'grid-cols-1'}`}>
        <FilePane
          paneId="left"
          active={activePane === 'left'}
          refreshToken={refreshToken}
          tagFilterId={tagFilterId}
          externalFolderId={paneFolders.left}
          onActivate={() => setActivePane('left')}
          onRequestNewFolder={(parentId) => {
            setNewFolderParentId(parentId);
            setNewFolderOpen(true);
          }}
          onRequestRename={(entry) => setRenameEntry(entry)}
          onRequestDelete={(entries) => setDeleteList(entries)}
          onRequestMove={(entryIds) => setMoveEntryIds(entryIds)}
          onRequestBatchRename={(entries) => setBatchRenameEntries(entries)}
          onRequestTag={(entryIds) => setTagAssignEntryIds(entryIds)}
          onRequestPreview={(entry, entries) => setPreviewState({ entries, currentId: entry.id })}
          onRequestContextMenu={(entry, position, paneId) => setContextMenu({ entry, position, paneId: paneId as 'left' | 'right' })}
          onRequestDownload={(entry) => window.location.href = `/api/app/download/${entry.id}`}
          onRequestDuplicate={handleDuplicate}
          onRequestToggleBookmark={handleToggleBookmark}
          onRefresh={refresh}
          onFolderChange={(paneId, folderId) => setPaneFolders((prev) => ({ ...prev, [paneId]: folderId }))}
        />

        {(splitView || activePane === 'right') && (
          <FilePane
            paneId="right"
            active={activePane === 'right'}
            refreshToken={refreshToken}
            tagFilterId={tagFilterId}
            externalFolderId={paneFolders.right}
            onActivate={() => setActivePane('right')}
            onRequestNewFolder={(parentId) => {
              setNewFolderParentId(parentId);
              setNewFolderOpen(true);
            }}
            onRequestRename={(entry) => setRenameEntry(entry)}
            onRequestDelete={(entries) => setDeleteList(entries)}
            onRequestMove={(entryIds) => setMoveEntryIds(entryIds)}
            onRequestBatchRename={(entries) => setBatchRenameEntries(entries)}
            onRequestTag={(entryIds) => setTagAssignEntryIds(entryIds)}
            onRequestPreview={(entry, entries) => setPreviewState({ entries, currentId: entry.id })}
            onRequestContextMenu={(entry, position, paneId) => setContextMenu({ entry, position, paneId: paneId as 'left' | 'right' })}
            onRequestDownload={(entry) => window.location.href = `/api/app/download/${entry.id}`}
            onRequestDuplicate={handleDuplicate}
            onRequestToggleBookmark={handleToggleBookmark}
            onRefresh={refresh}
            onFolderChange={(paneId, folderId) => setPaneFolders((prev) => ({ ...prev, [paneId]: folderId }))}
          />
        )}
      </div>

      {!splitView && (
        <div className="flex items-center justify-center gap-2 border-t border-gray-200 pt-3 text-sm">
          <button
            className={activePane === 'left' ? 'font-semibold text-gray-900' : 'text-gray-500'}
            onClick={() => setActivePane('left')}
          >
            Pane A
          </button>
          <button
            className={activePane === 'right' ? 'font-semibold text-gray-900' : 'text-gray-500'}
            onClick={() => setActivePane('right')}
          >
            Pane B
          </button>
        </div>
      )}

      <BookmarkPanel open={showBookmarks} onNavigate={(id) => setPaneFolders((prev) => ({ ...prev, [activePane]: id }))} />

      <NewFolderDialog
        open={newFolderOpen}
        parentId={newFolderParentId}
        onClose={() => {
          setNewFolderOpen(false);
          setNewFolderParentId(null);
          refresh();
        }}
      />

      <RenameDialog
        open={!!renameEntry}
        entry={renameEntry}
        onClose={() => {
          setRenameEntry(null);
          refresh();
        }}
      />

      <DeleteConfirmDialog
        open={deleteList.length > 0}
        entries={deleteList}
        onClose={() => setDeleteList([])}
        onConfirm={handleDeleteConfirm}
      />

      <MoveDialog
        open={moveEntryIds.length > 0}
        entryIds={moveEntryIds}
        currentFolderId={paneFolders[activePane]}
        onClose={() => {
          setMoveEntryIds([]);
          refresh();
        }}
      />

      <BatchRenameDialog
        open={batchRenameEntries.length > 0}
        entries={batchRenameEntries}
        onClose={() => {
          setBatchRenameEntries([]);
          refresh();
        }}
      />

      <TagAssignDialog
        open={tagAssignEntryIds.length > 0}
        entryIds={tagAssignEntryIds}
        currentTags={[]}
        onClose={() => {
          setTagAssignEntryIds([]);
          refresh();
        }}
      />

      <FileContextMenu
        entry={contextMenu?.entry || null}
        position={contextMenu?.position || null}
        onClose={() => setContextMenu(null)}
        actions={{
          onOpen: () => {
            if (contextMenu?.entry) {
              if (contextMenu.entry.entry_type === 'folder') {
                setPaneFolders((prev) => ({ ...prev, [contextMenu.paneId]: contextMenu.entry.id }));
              } else {
                setPreviewState({ entries: [contextMenu.entry], currentId: contextMenu.entry.id });
              }
            }
            setContextMenu(null);
          },
          onDownload: () => {
            if (contextMenu?.entry) window.location.href = `/api/app/download/${contextMenu.entry.id}`;
            setContextMenu(null);
          },
          onRename: () => {
            if (contextMenu?.entry) setRenameEntry(contextMenu.entry);
            setContextMenu(null);
          },
          onMove: () => {
            if (contextMenu?.entry) setMoveEntryIds([contextMenu.entry.id]);
            setContextMenu(null);
          },
          onDuplicate: () => {
            if (contextMenu?.entry) handleDuplicate(contextMenu.entry);
            setContextMenu(null);
          },
          onBookmark: () => {
            if (contextMenu?.entry) handleToggleBookmark(contextMenu.entry);
            setContextMenu(null);
          },
          onTag: () => {
            if (contextMenu?.entry) setTagAssignEntryIds([contextMenu.entry.id]);
            setContextMenu(null);
          },
          onDelete: () => {
            if (contextMenu?.entry) setDeleteList([contextMenu.entry]);
            setContextMenu(null);
          },
        }}
      />

      {previewState && (
        <FilePreview
          entries={previewState.entries}
          currentId={previewState.currentId}
          onClose={() => setPreviewState(null)}
          onChange={(id) => setPreviewState((prev) => (prev ? { ...prev, currentId: id } : prev))}
        />
      )}
      </div>
    </FileBrowserProvider>
  );
}

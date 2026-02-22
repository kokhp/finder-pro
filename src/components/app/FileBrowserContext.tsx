'use client';

import { createContext, useContext } from 'react';
import { Bookmark, Tag } from '@/types/file';

interface FileBrowserContextValue {
  tags: Tag[];
  bookmarks: Bookmark[];
  refresh: () => void;
}

const FileBrowserContext = createContext<FileBrowserContextValue>({
  tags: [],
  bookmarks: [],
  refresh: () => undefined,
});

export function FileBrowserProvider({
  tags,
  bookmarks,
  refresh,
  children,
}: FileBrowserContextValue & { children: React.ReactNode }) {
  return (
    <FileBrowserContext.Provider value={{ tags, bookmarks, refresh }}>
      {children}
    </FileBrowserContext.Provider>
  );
}

export function useFileBrowser() {
  return useContext(FileBrowserContext);
}

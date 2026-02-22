export interface Tag {
  id: string;
  name: string;
  color: string;
}

export interface FileEntry {
  id: string;
  user_id: string;
  parent_id: string | null;
  name: string;
  entry_type: 'file' | 'folder';
  mime_type: string | null;
  size: number | null;
  storage_key: string | null;
  created_at: string;
  updated_at: string;
  tags?: Tag[];
}

export interface Bookmark {
  id: string;
  file_entry_id: string;
  sort_order: number;
  created_at: string;
  entry: FileEntry;
}

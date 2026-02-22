-- FinderPro: Cloud File Manager Tables
-- Migration: 01_finderpro.sql

-- Core file/folder entries (unified hierarchy)
CREATE TABLE file_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES file_entries(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('file', 'folder')),
  mime_type TEXT,
  size BIGINT DEFAULT 0,
  storage_key TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE UNIQUE INDEX idx_file_entries_unique_name
  ON file_entries(user_id, COALESCE(parent_id, '00000000-0000-0000-0000-000000000000'::uuid), name);

CREATE INDEX idx_file_entries_user ON file_entries(user_id);
CREATE INDEX idx_file_entries_parent ON file_entries(parent_id);
CREATE INDEX idx_file_entries_type ON file_entries(user_id, entry_type);
CREATE INDEX idx_file_entries_search ON file_entries(user_id, name text_pattern_ops);

CREATE TRIGGER update_file_entries_updated_at
  BEFORE UPDATE ON file_entries
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- User bookmarks for quick access
CREATE TABLE bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  file_entry_id UUID NOT NULL REFERENCES file_entries(id) ON DELETE CASCADE,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(user_id, file_entry_id)
);

CREATE INDEX idx_bookmarks_user ON bookmarks(user_id);

-- User-defined tags for organizing files
CREATE TABLE tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color TEXT DEFAULT '#6B7280',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(user_id, name)
);

CREATE INDEX idx_tags_user ON tags(user_id);

-- Many-to-many: files <-> tags
CREATE TABLE file_entry_tags (
  file_entry_id UUID NOT NULL REFERENCES file_entries(id) ON DELETE CASCADE,
  tag_id UUID NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (file_entry_id, tag_id)
);

CREATE INDEX idx_file_entry_tags_tag ON file_entry_tags(tag_id);

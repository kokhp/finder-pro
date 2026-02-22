'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { deleteFile, downloadFile, uploadFile } from '@/lib/storage';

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
}

function parseTags(value: unknown): Tag[] {
  if (!value) return [];
  if (Array.isArray(value)) return value as Tag[];
  if (typeof value === 'string') {
    try {
      return JSON.parse(value) as Tag[];
    } catch {
      return [];
    }
  }
  return [];
}

function formatFileEntry(row: Record<string, any>): FileEntry {
  return {
    id: row.id as string,
    user_id: row.user_id as string,
    parent_id: (row.parent_id as string) || null,
    name: row.name as string,
    entry_type: row.entry_type as 'file' | 'folder',
    mime_type: (row.mime_type as string) || null,
    size: row.size ? Number(row.size) : 0,
    storage_key: (row.storage_key as string) || null,
    created_at: row.created_at as string,
    updated_at: row.updated_at as string,
    tags: parseTags(row.tags),
  };
}

async function requireUser() {
  const user = await getSession();
  if (!user) throw new Error('Not authenticated');
  return user;
}

function splitFileName(name: string): { base: string; ext: string } {
  const lastDot = name.lastIndexOf('.');
  if (lastDot <= 0) return { base: name, ext: '' };
  return { base: name.slice(0, lastDot), ext: name.slice(lastDot) };
}

async function ensureNameAvailable(sql: ReturnType<typeof db>, userId: string, parentId: string | null, name: string, excludeId?: string) {
  const existing = parentId
    ? await sql`SELECT id FROM file_entries WHERE user_id = ${userId} AND parent_id = ${parentId} AND name = ${name}`
    : await sql`SELECT id FROM file_entries WHERE user_id = ${userId} AND parent_id IS NULL AND name = ${name}`;

  if (excludeId) {
    if (existing.some((row) => row.id !== excludeId)) throw new Error('Name already exists');
  } else if (existing.length > 0) {
    throw new Error('Name already exists');
  }
}

async function resolveCopyName(sql: ReturnType<typeof db>, userId: string, parentId: string | null, name: string) {
  let candidate = `${name} copy`;
  let index = 2;

  while (true) {
    const existing = parentId
      ? await sql`SELECT id FROM file_entries WHERE user_id = ${userId} AND parent_id = ${parentId} AND name = ${candidate} LIMIT 1`
      : await sql`SELECT id FROM file_entries WHERE user_id = ${userId} AND parent_id IS NULL AND name = ${candidate} LIMIT 1`;
    if (existing.length === 0) return candidate;
    candidate = `${name} copy ${index}`;
    index += 1;
  }
}

export async function listEntries(parentId: string | null): Promise<FileEntry[]> {
  const user = await requireUser();
  const sql = db();

  const rows = parentId
    ? await sql`
        SELECT fe.*, COALESCE(json_agg(json_build_object('id', t.id, 'name', t.name, 'color', t.color)) FILTER (WHERE t.id IS NOT NULL), '[]') AS tags
        FROM file_entries fe
        LEFT JOIN file_entry_tags fet ON fet.file_entry_id = fe.id
        LEFT JOIN tags t ON t.id = fet.tag_id
        WHERE fe.user_id = ${user.id} AND fe.parent_id = ${parentId}
        GROUP BY fe.id
        ORDER BY (fe.entry_type = 'folder') DESC, fe.name ASC
      `
    : await sql`
        SELECT fe.*, COALESCE(json_agg(json_build_object('id', t.id, 'name', t.name, 'color', t.color)) FILTER (WHERE t.id IS NOT NULL), '[]') AS tags
        FROM file_entries fe
        LEFT JOIN file_entry_tags fet ON fet.file_entry_id = fe.id
        LEFT JOIN tags t ON t.id = fet.tag_id
        WHERE fe.user_id = ${user.id} AND fe.parent_id IS NULL
        GROUP BY fe.id
        ORDER BY (fe.entry_type = 'folder') DESC, fe.name ASC
      `;

  return rows.map(formatFileEntry);
}

export async function getEntry(id: string): Promise<FileEntry | null> {
  const user = await requireUser();
  const sql = db();
  const rows = await sql`
    SELECT fe.*, COALESCE(json_agg(json_build_object('id', t.id, 'name', t.name, 'color', t.color)) FILTER (WHERE t.id IS NOT NULL), '[]') AS tags
    FROM file_entries fe
    LEFT JOIN file_entry_tags fet ON fet.file_entry_id = fe.id
    LEFT JOIN tags t ON t.id = fet.tag_id
    WHERE fe.user_id = ${user.id} AND fe.id = ${id}
    GROUP BY fe.id
    LIMIT 1
  `;
  if (rows.length === 0) return null;
  return formatFileEntry(rows[0]);
}

export async function getFolderPath(folderId: string | null): Promise<{ id: string; name: string }[]> {
  const user = await requireUser();
  if (!folderId) return [];
  const sql = db();
  const rows = await sql`
    WITH RECURSIVE path AS (
      SELECT id, name, parent_id
      FROM file_entries
      WHERE id = ${folderId} AND user_id = ${user.id}
      UNION ALL
      SELECT fe.id, fe.name, fe.parent_id
      FROM file_entries fe
      JOIN path p ON p.parent_id = fe.id
      WHERE fe.user_id = ${user.id}
    )
    SELECT id, name FROM path
  `;

  return rows.reverse().map((row) => ({ id: row.id as string, name: row.name as string }));
}

export async function createFolder(name: string, parentId: string | null): Promise<FileEntry> {
  const user = await requireUser();
  const trimmed = name.trim();
  if (!trimmed) throw new Error('Name is required');
  if (/[\\/]/.test(trimmed)) throw new Error('Name cannot contain slashes');

  const sql = db();
  await ensureNameAvailable(sql, user.id, parentId, trimmed);

  const rows = await sql`
    INSERT INTO file_entries (user_id, parent_id, name, entry_type)
    VALUES (${user.id}, ${parentId}, ${trimmed}, 'folder')
    RETURNING *
  `;

  revalidatePath('/app');
  return formatFileEntry(rows[0]);
}

export async function renameEntry(id: string, newName: string): Promise<void> {
  const user = await requireUser();
  const trimmed = newName.trim();
  if (!trimmed) throw new Error('Name is required');
  if (/[\\/]/.test(trimmed)) throw new Error('Name cannot contain slashes');

  const sql = db();
  const rows = await sql`SELECT id, parent_id FROM file_entries WHERE id = ${id} AND user_id = ${user.id} LIMIT 1`;
  if (rows.length === 0) throw new Error('Entry not found');

  const parentId = rows[0].parent_id as string | null;
  await ensureNameAvailable(sql, user.id, parentId, trimmed, id);

  await sql`UPDATE file_entries SET name = ${trimmed} WHERE id = ${id}`;
  revalidatePath('/app');
}

export async function moveEntries(entryIds: string[], targetFolderId: string | null): Promise<void> {
  const user = await requireUser();
  if (entryIds.length === 0) return;

  const sql = db();

  if (targetFolderId) {
    const target = await sql`
      SELECT id, entry_type FROM file_entries WHERE id = ${targetFolderId} AND user_id = ${user.id} LIMIT 1
    `;
    if (target.length === 0 || target[0].entry_type !== 'folder') throw new Error('Target folder not found');

    const descendants = await sql`
      WITH RECURSIVE tree AS (
        SELECT id, parent_id FROM file_entries WHERE user_id = ${user.id} AND id = ANY(${entryIds}::uuid[])
        UNION ALL
        SELECT fe.id, fe.parent_id FROM file_entries fe JOIN tree t ON fe.parent_id = t.id
      )
      SELECT id FROM tree WHERE id = ${targetFolderId} LIMIT 1
    `;
    if (descendants.length > 0) throw new Error('Cannot move into a descendant');
  }

  await sql`
    UPDATE file_entries
    SET parent_id = ${targetFolderId}
    WHERE user_id = ${user.id} AND id = ANY(${entryIds}::uuid[])
  `;

  revalidatePath('/app');
}

export async function deleteEntries(entryIds: string[]): Promise<void> {
  const user = await requireUser();
  if (entryIds.length === 0) return;
  const sql = db();

  const files = await sql`
    WITH RECURSIVE to_delete AS (
      SELECT id FROM file_entries WHERE user_id = ${user.id} AND id = ANY(${entryIds}::uuid[])
      UNION ALL
      SELECT fe.id FROM file_entries fe JOIN to_delete td ON fe.parent_id = td.id
    )
    SELECT storage_key FROM file_entries WHERE id IN (SELECT id FROM to_delete) AND entry_type = 'file' AND storage_key IS NOT NULL
  `;

  await sql`
    WITH RECURSIVE to_delete AS (
      SELECT id FROM file_entries WHERE user_id = ${user.id} AND id = ANY(${entryIds}::uuid[])
      UNION ALL
      SELECT fe.id FROM file_entries fe JOIN to_delete td ON fe.parent_id = td.id
    )
    DELETE FROM file_entries WHERE id IN (SELECT id FROM to_delete)
  `;

  await Promise.all(
    files.map((row) => deleteFile(row.storage_key as string))
  );

  revalidatePath('/app');
}

export async function duplicateEntry(id: string): Promise<FileEntry> {
  const user = await requireUser();
  const sql = db();

  const rows = await sql`SELECT * FROM file_entries WHERE id = ${id} AND user_id = ${user.id} LIMIT 1`;
  if (rows.length === 0) throw new Error('Entry not found');

  const entry = formatFileEntry(rows[0]);
  const newName = await resolveCopyName(sql, user.id, entry.parent_id, entry.name);

  if (entry.entry_type === 'folder') {
    const inserted = await sql`
      INSERT INTO file_entries (user_id, parent_id, name, entry_type)
      VALUES (${user.id}, ${entry.parent_id}, ${newName}, 'folder')
      RETURNING *
    `;

    revalidatePath('/app');
    return formatFileEntry(inserted[0]);
  }

  if (!entry.storage_key) throw new Error('File missing storage');
  const { data } = await downloadFile(entry.storage_key);
  const storageKey = await uploadFile(user.id, newName, data, entry.mime_type || 'application/octet-stream');

  const inserted = await sql`
    INSERT INTO file_entries (user_id, parent_id, name, entry_type, mime_type, size, storage_key)
    VALUES (${user.id}, ${entry.parent_id}, ${newName}, 'file', ${entry.mime_type}, ${entry.size}, ${storageKey})
    RETURNING *
  `;

  revalidatePath('/app');
  return formatFileEntry(inserted[0]);
}

export async function batchRename(entries: { id: string; newName: string }[]): Promise<void> {
  const user = await requireUser();
  const sql = db();

  for (const entry of entries) {
    const trimmed = entry.newName.trim();
    if (!trimmed) throw new Error('Name is required');
    if (/[\\/]/.test(trimmed)) throw new Error('Name cannot contain slashes');

    const existing = await sql`SELECT id, parent_id FROM file_entries WHERE id = ${entry.id} AND user_id = ${user.id} LIMIT 1`;
    if (existing.length === 0) throw new Error('Entry not found');

    await ensureNameAvailable(sql, user.id, existing[0].parent_id as string | null, trimmed, entry.id);
    await sql`UPDATE file_entries SET name = ${trimmed} WHERE id = ${entry.id}`;
  }

  revalidatePath('/app');
}

export async function searchEntries(query: string): Promise<FileEntry[]> {
  const user = await requireUser();
  const sql = db();
  const q = `%${query}%`;

  const rows = await sql`
    SELECT fe.*, COALESCE(json_agg(json_build_object('id', t.id, 'name', t.name, 'color', t.color)) FILTER (WHERE t.id IS NOT NULL), '[]') AS tags
    FROM file_entries fe
    LEFT JOIN file_entry_tags fet ON fet.file_entry_id = fe.id
    LEFT JOIN tags t ON t.id = fet.tag_id
    WHERE fe.user_id = ${user.id} AND fe.name ILIKE ${q}
    GROUP BY fe.id
    ORDER BY (fe.entry_type = 'folder') DESC, fe.name ASC
    LIMIT 50
  `;

  return rows.map(formatFileEntry);
}

export async function listBookmarks(): Promise<(Bookmark & { entry: FileEntry })[]> {
  const user = await requireUser();
  const sql = db();
  const rows = await sql`
    SELECT b.id AS bookmark_id, b.file_entry_id, b.sort_order, b.created_at, fe.*
    FROM bookmarks b
    JOIN file_entries fe ON fe.id = b.file_entry_id
    WHERE b.user_id = ${user.id}
    ORDER BY b.sort_order ASC
  `;

  return rows.map((row) => ({
    id: row.bookmark_id as string,
    file_entry_id: row.file_entry_id as string,
    sort_order: Number(row.sort_order || 0),
    created_at: row.created_at as string,
    entry: formatFileEntry(row),
  }));
}

export async function toggleBookmark(fileEntryId: string): Promise<void> {
  const user = await requireUser();
  const sql = db();

  const existing = await sql`SELECT id FROM bookmarks WHERE user_id = ${user.id} AND file_entry_id = ${fileEntryId}`;
  if (existing.length > 0) {
    await sql`DELETE FROM bookmarks WHERE id = ${existing[0].id}`;
  } else {
    const maxOrder = await sql`SELECT COALESCE(MAX(sort_order), 0) AS max_order FROM bookmarks WHERE user_id = ${user.id}`;
    const nextOrder = Number(maxOrder[0]?.max_order || 0) + 1;
    await sql`
      INSERT INTO bookmarks (user_id, file_entry_id, sort_order)
      VALUES (${user.id}, ${fileEntryId}, ${nextOrder})
    `;
  }

  revalidatePath('/app');
}

export async function listTags(): Promise<Tag[]> {
  const user = await requireUser();
  const sql = db();
  const rows = await sql`SELECT id, name, color FROM tags WHERE user_id = ${user.id} ORDER BY name ASC`;
  return rows.map((row) => ({
    id: row.id as string,
    name: row.name as string,
    color: row.color as string,
  }));
}

export async function createTag(name: string, color: string): Promise<Tag> {
  const user = await requireUser();
  const trimmed = name.trim();
  if (!trimmed) throw new Error('Name is required');
  const sql = db();
  const rows = await sql`
    INSERT INTO tags (user_id, name, color)
    VALUES (${user.id}, ${trimmed}, ${color})
    RETURNING id, name, color
  `;
  revalidatePath('/app');
  return rows[0] as Tag;
}

export async function updateTag(id: string, name: string, color: string): Promise<void> {
  const user = await requireUser();
  const trimmed = name.trim();
  if (!trimmed) throw new Error('Name is required');
  const sql = db();
  await sql`UPDATE tags SET name = ${trimmed}, color = ${color} WHERE id = ${id} AND user_id = ${user.id}`;
  revalidatePath('/app');
}

export async function deleteTag(id: string): Promise<void> {
  const user = await requireUser();
  const sql = db();
  await sql`DELETE FROM tags WHERE id = ${id} AND user_id = ${user.id}`;
  revalidatePath('/app');
}

export async function tagEntry(fileEntryId: string, tagId: string): Promise<void> {
  const user = await requireUser();
  const sql = db();

  const valid = await sql`
    SELECT fe.id AS entry_id, t.id AS tag_id
    FROM file_entries fe, tags t
    WHERE fe.id = ${fileEntryId} AND fe.user_id = ${user.id}
      AND t.id = ${tagId} AND t.user_id = ${user.id}
  `;

  if (valid.length === 0) throw new Error('Invalid tag or entry');

  await sql`
    INSERT INTO file_entry_tags (file_entry_id, tag_id)
    VALUES (${fileEntryId}, ${tagId})
    ON CONFLICT DO NOTHING
  `;

  revalidatePath('/app');
}

export async function untagEntry(fileEntryId: string, tagId: string): Promise<void> {
  const user = await requireUser();
  const sql = db();
  await sql`
    DELETE FROM file_entry_tags
    USING tags
    WHERE file_entry_tags.file_entry_id = ${fileEntryId}
      AND file_entry_tags.tag_id = ${tagId}
      AND tags.id = ${tagId}
      AND tags.user_id = ${user.id}
  `;
  revalidatePath('/app');
}

export async function listEntriesByTag(tagId: string): Promise<FileEntry[]> {
  const user = await requireUser();
  const sql = db();
  const rows = await sql`
    SELECT fe.*, COALESCE(json_agg(json_build_object('id', t.id, 'name', t.name, 'color', t.color)) FILTER (WHERE t.id IS NOT NULL), '[]') AS tags
    FROM file_entry_tags fet
    JOIN file_entries fe ON fe.id = fet.file_entry_id
    LEFT JOIN tags t ON t.id = fet.tag_id
    WHERE fet.tag_id = ${tagId} AND fe.user_id = ${user.id}
    GROUP BY fe.id
    ORDER BY (fe.entry_type = 'folder') DESC, fe.name ASC
  `;

  return rows.map(formatFileEntry);
}

export async function getStorageStats(): Promise<{
  totalFiles: number;
  totalFolders: number;
  totalSize: number;
  recentFiles: FileEntry[];
  bookmarks: number;
}> {
  const user = await requireUser();
  const sql = db();

  const totals = await sql`
    SELECT
      COUNT(*) FILTER (WHERE entry_type = 'file') AS total_files,
      COUNT(*) FILTER (WHERE entry_type = 'folder') AS total_folders,
      COALESCE(SUM(size) FILTER (WHERE entry_type = 'file'), 0) AS total_size
    FROM file_entries
    WHERE user_id = ${user.id}
  `;

  const bookmarkRows = await sql`SELECT COUNT(*) AS count FROM bookmarks WHERE user_id = ${user.id}`;

  const recent = await sql`
    SELECT fe.*,
      COALESCE(json_agg(json_build_object('id', t.id, 'name', t.name, 'color', t.color)) FILTER (WHERE t.id IS NOT NULL), '[]') AS tags
    FROM file_entries fe
    LEFT JOIN file_entry_tags fet ON fet.file_entry_id = fe.id
    LEFT JOIN tags t ON t.id = fet.tag_id
    WHERE fe.user_id = ${user.id} AND fe.entry_type = 'file'
    GROUP BY fe.id
    ORDER BY fe.updated_at DESC
    LIMIT 10
  `;

  return {
    totalFiles: Number(totals[0]?.total_files || 0),
    totalFolders: Number(totals[0]?.total_folders || 0),
    totalSize: Number(totals[0]?.total_size || 0),
    recentFiles: recent.map(formatFileEntry),
    bookmarks: Number(bookmarkRows[0]?.count || 0),
  };
}

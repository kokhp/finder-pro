import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { uploadFile } from '@/lib/storage';

const MAX_FILE_SIZE = 50 * 1024 * 1024;

function splitFileName(name: string): { base: string; ext: string } {
  const lastDot = name.lastIndexOf('.');
  if (lastDot <= 0) return { base: name, ext: '' };
  return { base: name.slice(0, lastDot), ext: name.slice(lastDot) };
}

async function resolveNameConflict(sql: ReturnType<typeof db>, userId: string, parentId: string | null, name: string) {
  const { base, ext } = splitFileName(name);
  let candidate = name;
  let index = 1;

  while (true) {
    const existing = parentId
      ? await sql`SELECT id FROM file_entries WHERE user_id = ${userId} AND parent_id = ${parentId} AND name = ${candidate} LIMIT 1`
      : await sql`SELECT id FROM file_entries WHERE user_id = ${userId} AND parent_id IS NULL AND name = ${candidate} LIMIT 1`;

    if (existing.length === 0) return candidate;
    candidate = `${base} (${index})${ext}`;
    index += 1;
  }
}

export async function POST(request: Request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 });
  }

  const file = formData.get('file') as File | null;
  if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 });
  if (file.size > MAX_FILE_SIZE) return NextResponse.json({ error: 'File too large' }, { status: 413 });

  const parentIdRaw = formData.get('parentId');
  const parentId = typeof parentIdRaw === 'string' && parentIdRaw.length > 0 ? parentIdRaw : null;

  try {
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const sql = db();

    const name = await resolveNameConflict(sql, user.id, parentId, file.name);
    const storageKey = await uploadFile(user.id, name, buffer, file.type || 'application/octet-stream');

    const rows = await sql`
      INSERT INTO file_entries (user_id, parent_id, name, entry_type, mime_type, size, storage_key)
      VALUES (${user.id}, ${parentId}, ${name}, 'file', ${file.type || 'application/octet-stream'}, ${file.size}, ${storageKey})
      RETURNING *
    `;

    return NextResponse.json(rows[0], { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Storage error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

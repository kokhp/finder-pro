import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { downloadFile } from '@/lib/storage';

interface RouteParams {
  params: { id: string };
}

export async function GET(_request: Request, { params }: RouteParams) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const sql = db();
  const rows = await sql`
    SELECT id, user_id, name, mime_type, storage_key
    FROM file_entries
    WHERE id = ${params.id}
    LIMIT 1
  `;

  const entry = rows[0];
  if (!entry) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (entry.user_id !== user.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  if (!entry.storage_key) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const { data } = await downloadFile(entry.storage_key as string);
  const mimeType = (entry.mime_type as string) || 'application/octet-stream';

  const body = new Uint8Array(data);
  return new Response(body, {
    headers: {
      'Content-Type': mimeType,
      'Content-Disposition': `attachment; filename="${entry.name}"`,
    },
  });
}

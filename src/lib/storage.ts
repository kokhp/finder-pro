// Swap this implementation for S3/R2/Vercel Blob in production

import { mkdir, readFile, unlink, writeFile } from 'fs/promises';
import { join, dirname } from 'path';
import crypto from 'crypto';

function sanitizeFileName(fileName: string): string {
  return fileName.replace(/[\\/]/g, '_');
}

export async function uploadFile(
  userId: string,
  fileName: string,
  data: Buffer,
  mimeType: string
): Promise<string> {
  const safeName = sanitizeFileName(fileName);
  const id = crypto.randomUUID();
  const storageKey = join('uploads', userId, `${id}-${safeName}`);
  const fullPath = join(process.cwd(), storageKey);
  await mkdir(dirname(fullPath), { recursive: true });
  await writeFile(fullPath, data);
  return storageKey;
}

export async function downloadFile(storageKey: string): Promise<{ data: Buffer; mimeType: string }> {
  const fullPath = join(process.cwd(), storageKey);
  const data = await readFile(fullPath);
  const mimeType = 'application/octet-stream';
  return { data, mimeType };
}

export async function deleteFile(storageKey: string): Promise<void> {
  const fullPath = join(process.cwd(), storageKey);
  await unlink(fullPath).catch(() => undefined);
}

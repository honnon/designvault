import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import crypto from 'crypto';

const allowed = new Map([['image/jpeg', 5 * 1024 * 1024], ['image/png', 5 * 1024 * 1024], ['image/webp', 5 * 1024 * 1024], ['video/mp4', 50 * 1024 * 1024], ['audio/mpeg', 25 * 1024 * 1024], ['application/zip', 250 * 1024 * 1024]]);
export async function savePrivateUpload(file: File) {
  const limit = allowed.get(file.type);
  if (!limit) throw new Error('Unsupported file type');
  if (file.size <= 0 || file.size > limit) throw new Error('File exceeds the allowed size');
  const root = path.join(process.cwd(), '.data', 'private');
  await mkdir(root, { recursive: true });
  const storageId = crypto.randomUUID();
  await writeFile(path.join(root, storageId), Buffer.from(await file.arrayBuffer()));
  return { storageId, contentType: file.type, size: file.size };
}

import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import crypto from 'crypto';

const allowed = new Map<string, { contentType: string; maxBytes: number }>([
  ['jpg', { contentType: 'image/jpeg', maxBytes: 5 * 1024 * 1024 }], ['jpeg', { contentType: 'image/jpeg', maxBytes: 5 * 1024 * 1024 }],
  ['png', { contentType: 'image/png', maxBytes: 5 * 1024 * 1024 }], ['webp', { contentType: 'image/webp', maxBytes: 5 * 1024 * 1024 }],
  ['svg', { contentType: 'image/svg+xml', maxBytes: 5 * 1024 * 1024 }], ['mp4', { contentType: 'video/mp4', maxBytes: 50 * 1024 * 1024 }],
  ['mp3', { contentType: 'audio/mpeg', maxBytes: 25 * 1024 * 1024 }], ['zip', { contentType: 'application/zip', maxBytes: 250 * 1024 * 1024 }],
  ['otf', { contentType: 'font/otf', maxBytes: 25 * 1024 * 1024 }], ['ttf', { contentType: 'font/ttf', maxBytes: 25 * 1024 * 1024 }],
  ['woff', { contentType: 'font/woff', maxBytes: 25 * 1024 * 1024 }], ['woff2', { contentType: 'font/woff2', maxBytes: 25 * 1024 * 1024 }],
  ['psd', { contentType: 'image/vnd.adobe.photoshop', maxBytes: 150 * 1024 * 1024 }], ['fig', { contentType: 'application/octet-stream', maxBytes: 250 * 1024 * 1024 }],
]);
export async function savePrivateUpload(file: File) {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  const fileType = allowed.get(extension);
  if (!fileType) throw new Error('Unsupported file type');
  if (file.size <= 0 || file.size > fileType.maxBytes) throw new Error('File exceeds the allowed size');
  const root = path.join(process.cwd(), '.data', 'private');
  await mkdir(root, { recursive: true });
  const storageId = crypto.randomUUID();
  await writeFile(path.join(root, storageId), Buffer.from(await file.arrayBuffer()));
  return { storageId, contentType: fileType.contentType, size: file.size };
}

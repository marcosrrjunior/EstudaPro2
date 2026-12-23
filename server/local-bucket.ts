import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';

const DOCUMENTS_ROOT = path.resolve(process.cwd(), '.estudapro-local', 'documents');

function safePath(key: string): string {
  if (!key || key.includes('\0')) {
    throw new Error('Invalid storage key');
  }
  const normalized = path.normalize(key).replace(/^(\.\.(\/|\\|$))+/, '');
  const full = path.resolve(DOCUMENTS_ROOT, normalized);
  if (!full.startsWith(DOCUMENTS_ROOT + path.sep)) {
    throw new Error('Storage path traversal blocked');
  }
  return full;
}

export interface LocalBucketObject {
  body: ReadableStream<Uint8Array>;
  size: number;
  arrayBuffer(): Promise<ArrayBuffer>;
}

export interface LocalBucket {
  put(key: string, value: Uint8Array | ArrayBuffer, options?: { httpMetadata?: { contentType?: string } }): Promise<void>;
  get(key: string, options?: { range?: { offset: number; length: number } }): Promise<LocalBucketObject | null>;
  delete(key: string | string[]): Promise<void>;
}

export const localBucket: LocalBucket = {
  async put(key, value) {
    const filePath = safePath(key);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const bytes = value instanceof Uint8Array ? value : new Uint8Array(value);
    const tmp = `${filePath}.tmp`;
    fs.writeFileSync(tmp, bytes);
    fs.renameSync(tmp, filePath);
  },

  async get(key, options) {
    const filePath = safePath(key);
    if (!fs.existsSync(filePath)) return null;
    const stat = fs.statSync(filePath);
    const start = options?.range ? options.range.offset : 0;
    const end = options?.range ? options.range.offset + options.range.length - 1 : stat.size - 1;
    const size = Math.max(0, end - start + 1);

    const nodeStream = fs.createReadStream(filePath, { start, end });
    const body = Readable.toWeb(nodeStream) as unknown as ReadableStream<Uint8Array>;

    return {
      body,
      size,
      async arrayBuffer() {
        const fd = fs.openSync(filePath, 'r');
        try {
          const buf = Buffer.alloc(size);
          fs.readSync(fd, buf, 0, size, start);
          return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
        } finally {
          fs.closeSync(fd);
        }
      },
    };
  },

  async delete(key) {
    const keys = Array.isArray(key) ? key : [key];
    for (const k of keys) {
      const filePath = safePath(k);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
  },
};

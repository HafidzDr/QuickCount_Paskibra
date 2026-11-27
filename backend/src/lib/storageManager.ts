import fs from 'node:fs';
import path from 'node:path';

export type StorageCategory =
  | 'auth'
  | 'competitions'
  | 'teams'
  | 'finance'
  | 'votes'
  | 'audit'
  | 'uploads';

export type UploadCategory = 'images' | 'documents' | 'receipts';

const BASE_STORAGE_DIR = path.resolve(process.cwd(), 'storage');

export class StorageManager {
  private baseDir: string;

  constructor(customBaseDir?: string) {
    this.baseDir = customBaseDir || BASE_STORAGE_DIR;
    this.ensureDirectories();
  }

  private ensureDirectories() {
    const dirs = [
      path.join(this.baseDir, 'auth'),
      path.join(this.baseDir, 'competitions'),
      path.join(this.baseDir, 'teams'),
      path.join(this.baseDir, 'finance'),
      path.join(this.baseDir, 'votes'),
      path.join(this.baseDir, 'audit'),
      path.join(this.baseDir, 'uploads', 'images'),
      path.join(this.baseDir, 'uploads', 'documents'),
      path.join(this.baseDir, 'uploads', 'receipts'),
    ];
    for (const d of dirs) {
      if (!fs.existsSync(d)) {
        fs.mkdirSync(d, { recursive: true });
      }
    }
  }

  // Cross-platform safe JSON persistence
  writeJson<T>(category: StorageCategory, filename: string, data: T): void {
    this.ensureDirectories();
    const targetPath = path.join(this.baseDir, category, filename);
    const serialized = JSON.stringify(data, null, 2);
    try {
      fs.writeFileSync(targetPath, serialized, 'utf8');
    } catch {
      // Retry in case of transient Windows/OneDrive lock
      try {
        fs.writeFileSync(targetPath, serialized, 'utf8');
      } catch {
        // ignore disk write failure during static build
      }
    }
  }

  readJson<T>(category: StorageCategory, filename: string, fallback: T): T {
    this.ensureDirectories();
    const targetPath = path.join(this.baseDir, category, filename);
    if (!fs.existsSync(targetPath)) {
      return fallback;
    }
    try {
      const content = fs.readFileSync(targetPath, 'utf8');
      return JSON.parse(content) as T;
    } catch {
      return fallback;
    }
  }

  // File upload handler with type-based directory segregation & path traversal / magic-byte protection
  saveUpload(
    type: UploadCategory,
    filename: string,
    buffer: Buffer,
    allowedMimes?: string[],
    mimeType?: string
  ): { relativePath: string; fullPath: string } {
    this.ensureDirectories();
    if (allowedMimes && mimeType && !allowedMimes.includes(mimeType)) {
      throw new Error(`Tipe file ${mimeType} tidak diizinkan untuk kategori ${type}.`);
    }

    // Magic-byte verification to prevent spoofed Content-Type executables
    if (mimeType === 'image/png' && !(buffer.length >= 4 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47)) {
      throw new Error('Header file PNG tidak valid.');
    }
    if (mimeType === 'image/jpeg' && !(buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff)) {
      throw new Error('Header file JPEG tidak valid.');
    }
    if (mimeType === 'application/pdf' && !(buffer.length >= 4 && buffer.subarray(0, 4).toString('ascii') === '%PDF')) {
      throw new Error('Header file PDF tidak valid.');
    }

    const baseName = path.basename(filename).replace(/\.\./g, '');
    const safeName = `${Date.now()}-${baseName.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    const targetDir = path.resolve(this.baseDir, 'uploads', type);
    const fullPath = path.resolve(targetDir, safeName);

    // Path traversal boundary enforcement
    if (!fullPath.startsWith(targetDir + path.sep)) {
      throw new Error('Path traversal terdeteksi dan ditolak.');
    }

    fs.writeFileSync(fullPath, buffer);

    return {
      relativePath: `storage/uploads/${type}/${safeName}`,
      fullPath,
    };
  }

  getStorageStats() {
    this.ensureDirectories();
    const getCount = (cat: string) => {
      const p = path.join(this.baseDir, cat);
      return fs.existsSync(p) ? fs.readdirSync(p).length : 0;
    };
    return {
      authFiles: getCount('auth'),
      competitionFiles: getCount('competitions'),
      teamFiles: getCount('teams'),
      financeFiles: getCount('finance'),
      voteFiles: getCount('votes'),
      auditFiles: getCount('audit'),
      uploadImages: getCount(path.join('uploads', 'images')),
      uploadDocs: getCount(path.join('uploads', 'documents')),
      uploadReceipts: getCount(path.join('uploads', 'receipts')),
    };
  }
}

export const storageManager = new StorageManager();

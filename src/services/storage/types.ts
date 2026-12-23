/**
 * Contratos de armazenamento local offline-first (Camada 4).
 *
 * Estrutura prevista no diretório privado do aplicativo Android:
 * EstudaPro/
 *   database/estudapro.db
 *   documents/
 *   annotations/
 *   thumbnails/
 *   cache/
 *   preferences/
 *   sync/pending_operations/
 */

export type LocalStorageDirectory =
  | 'database'
  | 'documents'
  | 'annotations'
  | 'thumbnails'
  | 'cache'
  | 'preferences'
  | 'sync/pending_operations';

export interface LocalFileEntry {
  relativePath: string;
  sizeBytes: number;
  updatedAtIso: string;
}

export interface StorageUsageSummary {
  documentsBytes: number;
  annotationsBytes: number;
  thumbnailsBytes: number;
  cacheBytes: number;
  databaseBytes: number;
}

export interface ReadingTimerSegment {
  documentId: string;
  userId: string;
  accumulatedMs: number;
  lastUpdatedAtIso: string;
}

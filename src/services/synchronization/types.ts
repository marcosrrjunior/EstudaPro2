/**
 * Contratos de sincronização incremental offline-first (Camada 5).
 * Nenhuma operação é descartada silenciosamente em caso de conflito.
 */

export type SyncOperationType = 'create' | 'update' | 'delete';

export type SyncOperationStatus = 'pending' | 'syncing' | 'failed' | 'done';

export interface SyncOperation<TPayload = unknown> {
  id: string;
  userId: string;
  entityId: string;
  entityType: string;
  operation: SyncOperationType;
  payload: TPayload;
  baseRevision: number;
  createdAt: string;
  retryCount: number;
  status: SyncOperationStatus;
}

export interface SyncConflict<TPayload = unknown> {
  operationId: string;
  entityId: string;
  entityType: string;
  localRevision: number;
  remoteRevision: number;
  localPayload: TPayload;
  remotePayload: TPayload;
  detectedAt: string;
}

export interface SyncBatchResult {
  appliedIds: string[];
  failedIds: string[];
  conflicts: SyncConflict[];
}

export interface SyncQueueRepository {
  enqueue<TPayload>(operation: Omit<SyncOperation<TPayload>, 'status' | 'retryCount'>): Promise<void>;
  listPending(userId: string, limit?: number): Promise<SyncOperation[]>;
  markStatus(operationId: string, status: SyncOperationStatus, incrementRetry?: boolean): Promise<void>;
  removeDone(userId: string): Promise<number>;
}

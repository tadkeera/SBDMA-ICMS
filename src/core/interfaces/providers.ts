export interface StoredFileMeta {
  storageKey: string;
  mimeType: string;
  fileSizeBytes: number;
  sha256Hash: string;
}

export interface IStorageProvider {
  putObject(key: string, buffer: Buffer, mimeType: string): Promise<StoredFileMeta>;
  getObject(key: string): Promise<Buffer>;
  deleteObject(key: string): Promise<void>;
  healthCheck(): Promise<{ ok: boolean; latencyMs: number }>;
}

export interface ICacheProvider {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttlSeconds?: number): Promise<void>;
  del(key: string): Promise<void>;
  invalidatePrefix(prefix: string): Promise<void>;
}

export interface IJobQueueProvider {
  enqueue(jobName: string, payload: Record<string, unknown>): Promise<string>;
}

export interface INotificationProvider {
  send(params: {
    userId: bigint;
    templateCode: string;
    channel: 'IN_APP' | 'EMAIL';
    variables: Record<string, string>;
  }): Promise<void>;
}

export interface IExternalAdapter {
  readonly code: string;
  healthCheck(): Promise<{ ok: boolean; latencyMs: number; message?: string }>;
  isEnabled(): Promise<boolean>;
}

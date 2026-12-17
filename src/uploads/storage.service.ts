export interface StorageService {
  put(key: string, contents: Buffer): Promise<void>;
  delete(key: string): Promise<void>;
}

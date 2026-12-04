export const PRIVATE_FILE_STORAGE = Symbol('PRIVATE_FILE_STORAGE');

export interface SignedUpload {
  path: string;
  token: string;
  signedUrl: string;
}

/** Private bucket for student documents and form files. Nothing is public: every read is a short-lived signed link. */
export interface PrivateFileStorage {
  createUpload(path: string): Promise<SignedUpload>;
  /** Signed read link; `downloadName` makes the browser save it under that name. */
  createViewUrl(path: string, ttlSeconds: number, downloadName?: string): Promise<string>;
  exists(path: string): Promise<boolean>;
}

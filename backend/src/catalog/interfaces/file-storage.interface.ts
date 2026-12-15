/**
 * File storage interface for evidence document uploads and downloads.
 * Supports S3-compatible storage (Railway Object Storage, GCS, AWS S3).
 */

export const FILE_STORAGE = Symbol('FileStorage');

export interface PresignedUrlResponse {
  uploadUrl: string;
  headers: Record<string, string>;
  expiresAt: Date;
}

export interface DownloadUrlResponse {
  downloadUrl: string;
  expiresAt: Date;
}

export interface FileStorage {
  /**
   * Get a presigned URL for uploading a file
   * @param objectKey - The storage key for the object
   * @param contentType - The MIME type of the file
   * @param sizeBytes - Expected file size in bytes
   * @returns Presigned URL and required headers for the upload
   */
  getPresignedUploadUrl(
    objectKey: string,
    contentType: string,
    sizeBytes: number,
  ): Promise<PresignedUrlResponse>;

  /**
   * Get a presigned URL for downloading a file
   * @param objectKey - The storage key for the object
   * @returns Presigned download URL
   */
  getPresignedDownloadUrl(objectKey: string): Promise<DownloadUrlResponse>;

  /**
   * Delete an object from storage
   * @param objectKey - The storage key for the object
   */
  deleteObject(objectKey: string): Promise<void>;

  /**
   * Check if an object exists
   * @param objectKey - The storage key for the object
   */
  objectExists(objectKey: string): Promise<boolean>;
}

import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import {
  getSignedUrl as getSignedGetUrl,
  getSignedUrl as getSignedPutUrl,
} from '@aws-sdk/s3-request-presigner';
import type { FileStorage } from '../catalog/interfaces/file-storage.interface';

@Injectable()
export class S3FileStorageService implements FileStorage {
  private readonly s3: S3Client;
  private readonly bucketName: string;

  constructor() {
    const region = process.env.NEON_BUCKET_REGION ?? 'auto';
    const endpoint = process.env.NEON_BUCKET_ENDPOINT;
    const accessKeyId = process.env.NEON_BUCKET_ACCESS_KEY_ID;
    const secretAccessKey = process.env.NEON_BUCKET_SECRET_ACCESS_KEY;

    if (!accessKeyId || !secretAccessKey || !endpoint || !process.env.NEON_BUCKET_NAME) {
      throw new InternalServerErrorException('Neon Object Storage credentials not configured');
    }

    this.bucketName = process.env.NEON_BUCKET_NAME;
    this.s3 = new S3Client({
      region,
      endpoint,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
      forcePathStyle: true,
    });
  }

  async getPresignedUploadUrl(
    objectKey: string,
    contentType: string,
    sizeBytes: number,
  ): Promise<{
    uploadUrl: string;
    headers: Record<string, string>;
    expiresAt: Date;
  }> {
    const expiresIn = 3600; // 1 hour
    const expiresAt = new Date(Date.now() + expiresIn * 1000);

    const command = new PutObjectCommand({
      Bucket: this.bucketName,
      Key: objectKey,
      ContentType: contentType,
      ContentLength: sizeBytes,
    });

    let uploadUrl: string;
    try {
      uploadUrl = await getSignedPutUrl(this.s3, command, { expiresIn });
    } catch (error) {
      throw new NotFoundException('Failed to generate upload URL');
    }

    return {
      uploadUrl,
      headers: {
        'Content-Type': contentType,
        'Content-Length': sizeBytes.toString(),
      },
      expiresAt,
    };
  }

  async getPresignedDownloadUrl(objectKey: string): Promise<{
    downloadUrl: string;
    expiresAt: Date;
  }> {
    const expiresIn = 3600; // 1 hour
    const expiresAt = new Date(Date.now() + expiresIn * 1000);

    const command = new GetObjectCommand({
      Bucket: this.bucketName,
      Key: objectKey,
    });

    let downloadUrl: string;
    try {
      downloadUrl = await getSignedGetUrl(this.s3, command, { expiresIn });
    } catch (error) {
      throw new NotFoundException('Object not found');
    }

    return {
      downloadUrl,
      expiresAt,
    };
  }

  async deleteObject(objectKey: string): Promise<void> {
    const command = new DeleteObjectCommand({
      Bucket: this.bucketName,
      Key: objectKey,
    });

    try {
      await this.s3.send(command);
    } catch (error) {
      throw new NotFoundException('Object not found for deletion');
    }
  }

  async objectExists(objectKey: string): Promise<boolean> {
    const command = new HeadObjectCommand({
      Bucket: this.bucketName,
      Key: objectKey,
    });

    try {
      await this.s3.send(command);
      return true;
    } catch (error) {
      return false;
    }
  }
}
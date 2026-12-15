import { Module } from '@nestjs/common';
import { S3FileStorageService } from './s3-file-storage.service';
import { FILE_STORAGE } from '../catalog/interfaces/file-storage.interface';

@Module({
  providers: [
    {
      provide: FILE_STORAGE,
      useClass: S3FileStorageService,
    },
  ],
  exports: [S3FileStorageService, FILE_STORAGE],
})
export class FilesModule {}
import { Module } from '@nestjs/common';
import { LocalStorageService } from './local-storage.service';
import { ImageUploadService } from './image-upload.service';
import { STORAGE_SERVICE } from './storage.constants';

@Module({
  providers: [
    ImageUploadService,
    LocalStorageService,
    { provide: STORAGE_SERVICE, useExisting: LocalStorageService },
  ],
  exports: [ImageUploadService, STORAGE_SERVICE],
})
export class UploadsModule {}

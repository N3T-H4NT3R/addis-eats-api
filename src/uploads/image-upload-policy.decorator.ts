import { SetMetadata } from '@nestjs/common';

export const IMAGE_UPLOAD_POLICY = 'image-upload-policy';
export type ImageUploadTarget = 'restaurant' | 'dish';
export const ImageUploadPolicy = (target: ImageUploadTarget) =>
	SetMetadata(IMAGE_UPLOAD_POLICY, target);

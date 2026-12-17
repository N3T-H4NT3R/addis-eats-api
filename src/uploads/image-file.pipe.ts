import {
  MaxFileSizeValidator,
  ParseFilePipe,
  UnprocessableEntityException,
} from '@nestjs/common';
import { MAX_IMAGE_SIZE } from './image-upload.service';
import { ImageFileValidator } from './image-file.validator';

export function createImageFilePipe(): ParseFilePipe {
  return new ParseFilePipe({
    fileIsRequired: true,
    validators: [
      new MaxFileSizeValidator({ maxSize: MAX_IMAGE_SIZE }),
      new ImageFileValidator(),
    ],
    exceptionFactory: (message) => new UnprocessableEntityException(message),
  });
}

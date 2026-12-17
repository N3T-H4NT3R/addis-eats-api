import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import type { Area } from '../orders/order.types';

@Injectable()
export class ParseAreaPipe implements PipeTransform<string | undefined, Area | undefined> {
  transform(value: string | undefined): Area | undefined {
    if (value === undefined) {
      return undefined;
    }

    if (value.toLowerCase() === 'bole') {
      return 'Bole';
    }

    throw new BadRequestException('Area must be bole');
  }
}

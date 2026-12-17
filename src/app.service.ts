import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  async getHello(): Promise<string> {
    await new Promise((resolve) => setTimeout(resolve, 6000));
    return 'N3T H4NT3R';
  }
}

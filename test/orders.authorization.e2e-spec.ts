import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';

describe('Order authorization (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  async function accessToken(email: string): Promise<string> {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password: 'Password123!' })
      .expect(201);
    return response.body.accessToken as string;
  }

  it('returns only each seeded customer’s orders in the collection', async () => {
    for (const [email, expectedIds] of [
      ['customer@addiseats.test', [1, 3, 5, 7, 9, 11, 13]],
      ['staff@addiseats.test', [2, 4, 6, 8, 10, 12, 14]],
    ] as const) {
      const token = await accessToken(email);
      const response = await request(app.getHttpServer())
        .get('/orders?limit=20&offset=0')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.total).toBe(7);
      expect(response.body.items.map((order: { id: number }) => order.id).sort((a: number, b: number) => a - b)).toEqual(expectedIds);
    }
  });

  it('returns 404 rather than 403 for a stranger’s order', async () => {
    const token = await accessToken('customer@addiseats.test');
    await request(app.getHttpServer())
      .get('/orders/2')
      .set('Authorization', `Bearer ${token}`)
      .expect(404);
  });
});
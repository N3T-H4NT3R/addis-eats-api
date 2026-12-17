import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { NotificationsService } from '../src/notifications/notifications.service';

describe('Order confirmation outage (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const testingModule: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(NotificationsService)
      .useValue({
        orderPlaced: async () => {
          throw new Error('Simulated notification dispatch outage');
        },
      })
      .compile();

    app = testingModule.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns 201 even when notification dispatch rejects', async () => {
    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'customer@addiseats.test', password: 'Password123!' })
      .expect(201);

    await request(app.getHttpServer())
      .post('/orders')
      .set('Authorization', `Bearer ${login.body.accessToken as string}`)
      .send({
        customer: 'Selam',
        phone: '0912345678',
        area: 'Bole',
        restaurantId: 1,
        isScheduled: false,
        lines: [{ dishId: 1, quantity: 1 }],
      })
      .expect(201);

  });
});

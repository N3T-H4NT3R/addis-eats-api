import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import { io, type Socket } from 'socket.io-client';
import type { AddressInfo } from 'node:net';
import { AppModule } from '../src/app.module';

describe('Live order authorization (e2e)', () => {
  let app: INestApplication<App>;
  let origin: string;
  const sockets: Socket[] = [];

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    await app.listen(0);
    const address = app.getHttpServer().address() as AddressInfo;
    origin = `http://127.0.0.1:${address.port}`;
  });

  afterAll(async () => {
    for (const socket of sockets) socket.disconnect();
    await app.close();
  });

  function once<T>(socket: Socket, event: string): Promise<T> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`Timed out: ${event}`)), 5000);
      socket.once(event, (value: T) => {
        clearTimeout(timer);
        resolve(value);
      });
    });
  }

  async function accessToken(email: string): Promise<string> {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password: 'Password123!' })
      .expect(201);
    return response.body.accessToken as string;
  }

  function connect(token?: string): Socket {
    const socket = io(`${origin}/orders`, {
      ...(token ? { auth: { token } } : {}),
      transports: ['websocket'],
      reconnection: false,
    });
    sockets.push(socket);
    return socket;
  }

  it('disconnects anonymous sockets and only delivers watched-order changes to an authorized account', async () => {
    const anonymous = connect();
    await once(anonymous, 'disconnect');
    const invalid = connect('not-a-valid-token');
    await once(invalid, 'disconnect');

    const almaz = connect(await accessToken('customer@addiseats.test'));
    await once(almaz, 'connect');
    const denied = once<{
      statusCode: number;
      message: string;
      path: string;
      timestamp: string;
      requestId: string;
    }>(almaz, 'exception');
    almaz.emit('watchOrder', { orderId: 6 });
    const denial = await denied;
    expect(denial).toMatchObject({
      statusCode: 404,
      message: 'Unable to watch this order',
      path: '/orders/watchOrder',
    });
    expect(new Date(denial.timestamp).toISOString()).toBe(denial.timestamp);
    expect(denial.requestId).toBeTruthy();
    expect(Object.keys(denial).sort()).toEqual([
      'message',
      'path',
      'requestId',
      'statusCode',
      'timestamp',
    ]);

    const dawit = connect(await accessToken('staff@addiseats.test'));
    await once(dawit, 'connect');
    const watchAck = new Promise<{ watching: number }>((resolve) => {
      dawit.emit('watchOrder', { orderId: 6 }, resolve);
    });
    await expect(watchAck).resolves.toEqual({ watching: 6 });

    const liveUpdate = once<{
      orderId: number;
      previousStatus: string;
      status: string;
    }>(dawit, 'orderStatusChanged');
    await request(app.getHttpServer())
      .patch('/orders/6/status')
      .set('Authorization', `Bearer ${await accessToken('staff@addiseats.test')}`)
      .send({ status: 'PREPARING' })
      .expect(200);

    await expect(liveUpdate).resolves.toMatchObject({
      orderId: 6,
      previousStatus: 'PENDING',
      status: 'PREPARING',
    });
  });
});
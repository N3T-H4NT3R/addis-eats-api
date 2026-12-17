import { Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { appConfig } from '../config/app.config';
import type { JwtPayload } from '../auth/jwt.strategy';
import { DISH_UPDATED_EVENT, type DishUpdatedEvent } from './dish.events';
import { DishesWsAuthService } from './ws-auth';

interface DishesSocketData {
  user?: JwtPayload;
}

type DishesSocket = Socket & { data: DishesSocketData };

@WebSocketGateway({
  namespace: '/dishes',
  cors: {
    origin: [...appConfig.corsOrigins],
    credentials: true,
    methods: ['GET', 'POST'],
  },
})
export class DishesGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  private server!: Server;

  private readonly logger = new Logger(DishesGateway.name);

  constructor(private readonly auth: DishesWsAuthService) {}

  afterInit(): void {
    this.logger.log('Dishes WebSocket namespace initialized');
  }

  async handleConnection(client: DishesSocket): Promise<void> {
    const token = this.getToken(client);
    if (!token) {
      client.disconnect(true);
      return;
    }

    try {
      const user = await this.auth.authenticate(token);
      client.data.user = user;
      if (user.roles.includes('staff') && user.restaurantId !== undefined) {
        await client.join(`restaurant:${user.restaurantId}`);
      }
    } catch {
      client.disconnect(true);
    }
  }

  handleDisconnect(): void {}

  @OnEvent(DISH_UPDATED_EVENT)
  publishUpdated(event: DishUpdatedEvent): void {
    this.server.to(`restaurant:${event.dish.restaurantId}`).emit('dishUpdated', {
      dishId: event.dish.id,
      restaurantId: event.dish.restaurantId,
      dish: event.dish,
      occurredAt: event.occurredAt,
    });
  }

  private getToken(client: DishesSocket): string | undefined {
    const authToken = client.handshake.auth?.token;
    if (typeof authToken === 'string' && authToken.trim()) {
      return authToken.trim();
    }
    const authorization = client.handshake.headers.authorization;
    const header = Array.isArray(authorization)
      ? authorization[0]
      : authorization;
    return header?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim();
  }
}

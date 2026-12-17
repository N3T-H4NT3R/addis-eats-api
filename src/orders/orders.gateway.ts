import { Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import { OnEvent } from '@nestjs/event-emitter';
import type { Server, Socket } from 'socket.io';
import { OrderPolicy } from './order-policy';
import { OrdersService } from './orders.service';
import { ORDER_STATUS_CHANGED_EVENT } from './order.events';
import type { OrderStatusChangedEvent } from './order.events';
import type { JwtPayload } from '../auth/jwt.strategy';
import { WsAuthService } from './ws-auth';
import { appConfig } from '../config/app.config';
import { createApiError } from '../common/api-error';

interface OrdersSocketData {
  user?: JwtPayload;
}

type OrdersSocket = Socket & { data: OrdersSocketData };

interface WatchOrderRequest {
  orderId: number;
}

@WebSocketGateway({
  namespace: '/orders',
  cors: {
    origin: [...appConfig.corsOrigins],
    credentials: true,
    methods: ['GET', 'POST'],
  },
})
export class OrdersGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  private server!: Server;

  private readonly logger = new Logger(OrdersGateway.name);

  constructor(
    private readonly auth: WsAuthService,
    private readonly orders: OrdersService,
    private readonly policy: OrderPolicy,
  ) {}

  afterInit(): void {
    this.logger.log('Orders WebSocket namespace initialized');
  }

  async handleConnection(client: OrdersSocket): Promise<void> {
    this.logger.log(`Socket connection received: ${client.id}`);
    const token = this.getToken(client);
    if (!token) {
      client.disconnect(true);
      return;
    }

    try {
      const user = await this.auth.authenticate(token);
      client.data.user = user;
      await client.join(`user:${user.sub}`);
      if (user.roles.includes('staff') && user.restaurantId !== undefined) {
        await client.join(`restaurant:${user.restaurantId}`);
      }
      this.logger.log(`Socket authenticated: ${client.id} user=${user.sub}`);
    } catch {
      client.disconnect(true);
    }
  }

  handleDisconnect(client: OrdersSocket): void {
    const userId = client.data.user?.sub;
    this.logger.log(
      `Socket disconnected: ${client.id}${userId ? ` user=${userId}` : ''}`,
    );
  }

  @SubscribeMessage('watchOrder')
  async watchOrder(
    @ConnectedSocket() client: OrdersSocket,
    @MessageBody() request: WatchOrderRequest,
  ): Promise<{ watching: number }> {
    const user = client.data.user;
    if (
      !user ||
      !request ||
      !Number.isSafeInteger(request.orderId) ||
      request.orderId <= 0
    ) {
      throw this.watchOrderError(client);
    }

    try {
      const order = this.orders.findOne(request.orderId);
      if (!this.policy.can('read', user, order)) {
        throw new Error('Not authorized');
      }
      await client.join(`order:${order.id}`);
      return { watching: order.id };
    } catch {
      // Deliberately make a missing order indistinguishable from a forbidden one.
      throw this.watchOrderError(client);
    }
  }

  @OnEvent(ORDER_STATUS_CHANGED_EVENT)
  publishStatusChanged(event: OrderStatusChangedEvent): void {
    let audience = this.server
      .to(`order:${event.order.id}`)
      .to(`restaurant:${event.order.restaurantId}`);
    if (event.order.customerId !== undefined) {
      audience = audience.to(`user:${event.order.customerId}`);
    }
    audience.emit('orderStatusChanged', {
      orderId: event.order.id,
      previousStatus: event.previousStatus,
      status: event.order.status,
      occurredAt: event.occurredAt,
    });
  }

  private getToken(client: OrdersSocket): string | undefined {
    const authToken = client.handshake.auth?.token;
    if (typeof authToken === 'string' && authToken.trim()) {
      return authToken.trim();
    }

    const authorization = client.handshake.headers.authorization;
    const header = Array.isArray(authorization)
      ? authorization[0]
      : authorization;
    const match = header?.match(/^Bearer\s+(.+)$/i);
    return match?.[1]?.trim();
  }

  private watchOrderError(client: OrdersSocket): WsException {
    const requestIdHeader = client.handshake.headers['x-request-id'];
    const requestId = Array.isArray(requestIdHeader)
      ? requestIdHeader[0]
      : requestIdHeader;

    return new WsException(
      createApiError(
        404,
        'Unable to watch this order',
        `${client.nsp.name}/watchOrder`,
        requestId?.trim() || randomUUID(),
      ),
    );
  }
}
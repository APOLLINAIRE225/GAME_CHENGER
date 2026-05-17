import {
  ConnectedSocket,
  MessageBody,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({ cors: { origin: '*' }, namespace: '/marketplace' })
export class MarketplaceGateway implements OnGatewayDisconnect {
  @WebSocketServer() server: Server;

  private socketToUser = new Map<string, string>();

  constructor(private readonly jwt: JwtService) {}

  private verifyToken(token?: string): { sub: string } | null {
    if (!token) return null;
    try {
      return this.jwt.verify<{ sub: string }>(token);
    } catch {
      return null;
    }
  }

  handleDisconnect(client: Socket) {
    this.socketToUser.delete(client.id);
  }

  @SubscribeMessage('subscribe_marketplace_orders')
  onSubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { token?: string },
  ) {
    const payload = this.verifyToken(data?.token);
    if (!payload?.sub) {
      client.emit('error', { message: 'Non autorise' });
      return;
    }

    const room = this.getUserRoom(payload.sub);
    this.socketToUser.set(client.id, payload.sub);
    client.join(room);
    client.emit('marketplace_subscription_ready', { userId: payload.sub });
  }

  emitOrderStatusUpdate(
    userId: string,
    payload: {
      id: string;
      order_number: string;
      store_slug: string;
      status: 'pending' | 'confirmed' | 'rejected' | 'delivered';
      staff_notes?: string | null;
      total?: number;
      currency?: string;
      updated_at?: string;
    },
  ) {
    this.server.to(this.getUserRoom(userId)).emit('marketplace_order_status_updated', payload);
  }

  private getUserRoom(userId: string) {
    return `marketplace:user:${userId}`;
  }
}

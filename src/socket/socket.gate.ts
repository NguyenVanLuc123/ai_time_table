import {
  WebSocketGateway,
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import {NotFoundException } from '@nestjs/common';
import { LoginSessionService } from './login-session/login-session.service';


@WebSocketGateway({
  cors: {
    origin: ['http://localhost:5173','http://localhost:3001'], // hoặc domain thật
    credentials: true,
  },
})
export class SocketGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;

  constructor(private readonly loginSessionService: LoginSessionService) {}

  // Khi người dùng kết nối
  async handleConnection(client: Socket) {
      const userId = client.handshake.auth?.user_id || client.handshake.query?.user_id;

    if (!userId) {
      console.error('No user_id provided in socket connection');
      throw new NotFoundException("No user_id provided in socket connection")
    }
    await this.loginSessionService.createLoginSession(userId);
    console.log(`User ${userId} connected with socket ${client.id}`)
  }

  // Khi người dùng mất kết nối hoặc đóng tab
  async handleDisconnect(client: Socket) {
   const userId = client.handshake.auth?.user_id || client.handshake.query?.user_id;

    if (!userId) {
      console.error('No user_id provided in socket connection');
      throw new NotFoundException("No user_id provided in socket connection")
    }
    await this.loginSessionService.endLoginSession(userId);
    console.log(`User logout`) 
  }
}

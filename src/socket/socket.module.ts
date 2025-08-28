import { Module } from '@nestjs/common';
import { SocketGateway } from './socket.gate';
import { LoginSessionModule } from './login-session/login-session.module';


@Module({
  imports:[LoginSessionModule],
  providers: [SocketGateway]
})
export class SocketModule {}

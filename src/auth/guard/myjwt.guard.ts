import { AuthGuard } from '@nestjs/passport';

export class MyjwtGuard extends AuthGuard('jwt') {}

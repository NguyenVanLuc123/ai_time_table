import { AuthGuard } from '@nestjs/passport';

export class Google_auth_Guard extends AuthGuard('google') {}

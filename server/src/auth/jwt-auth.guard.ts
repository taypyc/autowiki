import {
    CanActivate,
    ExecutionContext,
    Injectable,
    UnauthorizedException,
} from '@nestjs/common';

import { verifyJwt } from '../utils/auth';
import type { AuthenticatedRequest } from './auth.types';

@Injectable()
export class JwtAuthGuard implements CanActivate {
    canActivate(context: ExecutionContext): boolean {
        const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
        const authHeader = req.headers?.authorization ?? '';
        const token = authHeader.startsWith('Bearer ')
            ? authHeader.slice('Bearer '.length).trim()
            : '';

        if (!token) {
            throw new UnauthorizedException('Sign in required.');
        }

        const payload = verifyJwt(token);
        if (!payload) {
            throw new UnauthorizedException('Invalid or expired session.');
        }

        req.user = payload;
        return true;
    }
}

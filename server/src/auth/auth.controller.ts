import { Body, Controller, Get, Headers, Post } from '@nestjs/common';

import { AuthService } from './auth.service';
import type { AuthResponse, AuthUser, SignInDto, SignUpDto } from './auth.types';

@Controller('auth')
export class AuthController {
    constructor(private readonly authService: AuthService) {}

    @Post('signup')
    signUp(@Body() dto: SignUpDto): Promise<AuthResponse> {
        return this.authService.signUp(dto);
    }

    @Post('signin')
    signIn(@Body() dto: SignInDto): Promise<AuthResponse> {
        return this.authService.signIn(dto);
    }

    @Get('me')
    me(@Headers('authorization') authorization?: string): Promise<AuthUser> {
        return this.authService.getMe(authorization);
    }
}

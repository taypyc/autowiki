import {
    BadRequestException,
    ConflictException,
    Injectable,
    UnauthorizedException,
} from '@nestjs/common';
import { eq } from 'drizzle-orm';

import { DatabaseService } from '../database/database.service';
import { UserRow, users } from '../database/schema';
import { EMAIL_REGEX } from '../utils/validation';
import type { AuthResponse, AuthUser, SignInDto, SignUpDto } from './auth.types';
import { hashPassword, signJwt, verifyJwt, verifyPassword } from '../utils/auth';
import { verifyCaptchaChallenge } from '../utils/captcha';

const MIN_PASSWORD_LENGTH = 6;

const toAuthUser = (row: UserRow): AuthUser => ({
    id: row.id,
    email: row.email,
    name: row.name,
    createdAt: row.createdAt.getTime(),
});

@Injectable()
export class AuthService {
    constructor(private readonly database: DatabaseService) {}

    async signUp(dto: SignUpDto): Promise<AuthResponse> {
        if (!verifyCaptchaChallenge(dto.captchaToken, dto.captcha)) {
            throw new BadRequestException('Invalid or expired CAPTCHA.');
        }

        const email = dto.email?.trim().toLowerCase() ?? '';
        const name = dto.name?.trim() ?? '';
        const password = dto.password ?? '';

        if (!email || !EMAIL_REGEX.test(email)) {
            throw new BadRequestException('A valid e-mail address is required.');
        }
        if (!name || name.length < 2) {
            throw new BadRequestException('Name must be at least 2 characters.');
        }
        if (password.length < MIN_PASSWORD_LENGTH) {
            throw new BadRequestException(
                `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
            );
        }

        const [existing] = await this.database.db
            .select({ id: users.id })
            .from(users)
            .where(eq(users.email, email))
            .limit(1);

        if (existing) {
            throw new ConflictException('An account with this e-mail already exists.');
        }

        const [created] = await this.database.db
            .insert(users)
            .values({
                email,
                name: name.slice(0, 100),
                passwordHash: hashPassword(password),
            })
            .returning();

        const user = toAuthUser(created);
        return {
            token: signJwt(user),
            user,
        };
    }

    async signIn(dto: SignInDto): Promise<AuthResponse> {
        if (!verifyCaptchaChallenge(dto.captchaToken, dto.captcha)) {
            throw new BadRequestException('Invalid or expired CAPTCHA.');
        }

        const email = dto.email?.trim().toLowerCase() ?? '';
        const password = dto.password ?? '';

        if (!email || !password) {
            throw new BadRequestException('E-mail and password are required.');
        }

        const [row] = await this.database.db
            .select()
            .from(users)
            .where(eq(users.email, email))
            .limit(1);

        if (!row || !verifyPassword(password, row.passwordHash)) {
            throw new UnauthorizedException('Invalid e-mail or password.');
        }

        const user = toAuthUser(row);
        return {
            token: signJwt(user),
            user,
        };
    }

    async getMe(authorization?: string): Promise<AuthUser> {
        const token = authorization?.startsWith('Bearer ')
            ? authorization.slice('Bearer '.length).trim()
            : '';

        if (!token) {
            throw new UnauthorizedException('Missing authorization token.');
        }

        const payload = verifyJwt(token);
        if (!payload) {
            throw new UnauthorizedException('Invalid or expired token.');
        }

        const [row] = await this.database.db
            .select()
            .from(users)
            .where(eq(users.id, payload.sub))
            .limit(1);

        if (!row) {
            throw new UnauthorizedException('User not found.');
        }

        return toAuthUser(row);
    }
}

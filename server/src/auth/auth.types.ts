export interface AuthUser {
    id: string;
    email: string;
    name: string;
    createdAt: number;
}

export interface SignUpDto {
    email: string;
    name: string;
    password: string;
    captcha?: string;
    captchaToken?: string;
}

export interface SignInDto {
    email: string;
    password: string;
    captcha?: string;
    captchaToken?: string;
}

export interface AuthResponse {
    token: string;
    user: AuthUser;
}

export interface JwtPayload {
    sub: string;
    email: string;
    name: string;
    iat: number;
    exp: number;
}

export interface AuthenticatedRequest {
    headers: { authorization?: string };
    user?: JwtPayload;
}

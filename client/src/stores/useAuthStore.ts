import create from 'zustand';
import { toast } from 'sonner';

import { parseApiError } from '@utils/api';

import type { AuthStore, AuthUser } from './types';

const API_BASE = '/api/auth';
const TOKEN_KEY = 'autowiki_token';

const readStoredToken = (): string | null => {
    try {
        return window.localStorage.getItem(TOKEN_KEY);
    } catch {
        return null;
    }
};

const writeStoredToken = (token: string | null) => {
    try {
        if (token) {
            window.localStorage.setItem(TOKEN_KEY, token);
        } else {
            window.localStorage.removeItem(TOKEN_KEY);
        }
    } catch (err) {
        console.warn('Failed to update auth storage:', err);
    }
};

export const useAuthStore = create<AuthStore>((set) => ({
    user: null,
    token: typeof window !== 'undefined' ? readStoredToken() : null,
    isLoading: false,
    error: null,

    hydrate: async () => {
        const token = readStoredToken();
        if (!token) {
            set({ user: null, token: null });
            return;
        }

        try {
            const res = await fetch(`${API_BASE}/me`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (!res.ok) {
                writeStoredToken(null);
                set({ user: null, token: null });
                return;
            }
            const user: AuthUser = await res.json();
            set({ user, token });
        } catch {
            set({ user: null, token: null });
        }
    },

    signIn: async (email, password, captcha, captchaToken) => {
        set({ isLoading: true, error: null });
        try {
            const res = await fetch(`${API_BASE}/signin`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password, captcha, captchaToken }),
            });
            if (!res.ok) {
                const message = await parseApiError(res);
                set({ isLoading: false, error: message });
                return false;
            }
            const data: { token: string; user: AuthUser } = await res.json();
            writeStoredToken(data.token);
            set({ user: data.user, token: data.token, isLoading: false });
            toast.success(`Signed in as ${data.user.name}`);
            return true;
        } catch (err) {
            set({
                isLoading: false,
                error: err instanceof Error ? err.message : 'Sign in failed',
            });
            return false;
        }
    },

    signUp: async (name, email, password, captcha, captchaToken) => {
        set({ isLoading: true, error: null });
        try {
            const res = await fetch(`${API_BASE}/signup`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name,
                    email,
                    password,
                    captcha,
                    captchaToken,
                }),
            });
            if (!res.ok) {
                const message = await parseApiError(res);
                set({ isLoading: false, error: message });
                return false;
            }
            const data: { token: string; user: AuthUser } = await res.json();
            writeStoredToken(data.token);
            set({ user: data.user, token: data.token, isLoading: false });
            toast.success(`Welcome, ${data.user.name}`);
            return true;
        } catch (err) {
            set({
                isLoading: false,
                error: err instanceof Error ? err.message : 'Sign up failed',
            });
            return false;
        }
    },

    signOut: () => {
        writeStoredToken(null);
        set({ user: null, token: null, error: null });
        toast.info('Signed out');
    },

    clearError: () => set({ error: null }),
}));

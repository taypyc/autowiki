import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Button } from '@components/Button';
import { CaptchaField } from '@components/CaptchaField';
import { useAuthStore } from '@stores/useAuthStore';

type AuthMode = 'signin' | 'signup';

const ALPHANUMERIC_LATIN = /^[A-Za-z0-9]+$/;

export const AuthView: React.FC = () => {
    const navigate = useNavigate();
    const [mode, setMode] = useState<AuthMode>('signin');
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [captchaInput, setCaptchaInput] = useState('');
    const [captchaToken, setCaptchaToken] = useState('');
    const [captchaRefreshKey, setCaptchaRefreshKey] = useState(0);
    const [captchaError, setCaptchaError] = useState<string | null>(null);

    const [isLoading, error, signIn, signUp, clearError] = useAuthStore(
        (state) => [
            state.isLoading,
            state.error,
            state.signIn,
            state.signUp,
            state.clearError,
        ]
    );

    const refreshCaptcha = () => {
        setCaptchaRefreshKey((prev) => prev + 1);
        setCaptchaInput('');
        setCaptchaError(null);
    };

    const switchMode = (nextMode: AuthMode) => {
        setMode(nextMode);
        clearError();
        refreshCaptcha();
    };

    const handleSubmit = async (evt: React.FormEvent) => {
        evt.preventDefault();
        const trimmedCaptcha = captchaInput.trim();
        if (!trimmedCaptcha) {
            setCaptchaError('CAPTCHA is required.');
            return;
        }
        if (!ALPHANUMERIC_LATIN.test(trimmedCaptcha)) {
            setCaptchaError('Use only Latin letters and digits.');
            return;
        }

        setCaptchaError(null);
        const ok =
            mode === 'signin'
                ? await signIn(email, password, trimmedCaptcha, captchaToken)
                : await signUp(
                      name,
                      email,
                      password,
                      trimmedCaptcha,
                      captchaToken
                  );
        if (ok) {
            navigate('/');
        } else {
            refreshCaptcha();
        }
    };

    return (
        <main className="mx-auto max-w-md px-4 py-14">
            <title>{mode === 'signin' ? 'Sign In - AutoWiki' : 'Sign Up - AutoWiki'}</title>
            <div className="rounded-2xl border border-black/6 bg-white p-7 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
                <div className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-stone-200/70 p-1">
                    <Button
                        variant="unstyled"
                        onClick={() => switchMode('signin')}
                        className={`cursor-pointer rounded-lg py-1.5 text-sm font-medium transition duration-150 ease-out active:scale-[0.98] motion-reduce:active:scale-100 ${
                            mode === 'signin'
                                ? 'bg-white text-stone-950 shadow-xs'
                                : 'text-stone-600 hover:text-stone-900'
                        }`}
                    >
                        Sign in
                    </Button>
                    <Button
                        variant="unstyled"
                        onClick={() => switchMode('signup')}
                        className={`cursor-pointer rounded-lg py-1.5 text-sm font-medium transition duration-150 ease-out active:scale-[0.98] motion-reduce:active:scale-100 ${
                            mode === 'signup'
                                ? 'bg-white text-stone-950 shadow-xs'
                                : 'text-stone-600 hover:text-stone-900'
                        }`}
                    >
                        Sign up
                    </Button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {mode === 'signup' && (
                        <div>
                            <label
                                htmlFor="auth-name"
                                className="mb-1 block text-xs font-medium text-stone-600"
                            >
                                Name
                            </label>
                            <input
                                id="auth-name"
                                name="name"
                                type="text"
                                autoComplete="name"
                                required
                                value={name}
                                onChange={(evt) => setName(evt.target.value)}
                                placeholder="Your name"
                                className="w-full rounded border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-400 focus:outline-none"
                            />
                        </div>
                    )}

                    <div>
                        <label
                            htmlFor="auth-email"
                            className="mb-1 block text-xs font-medium text-stone-600"
                        >
                            E-mail
                        </label>
                        <input
                            id="auth-email"
                            name="email"
                            type="email"
                            autoComplete="email"
                            required
                            value={email}
                            onChange={(evt) => setEmail(evt.target.value)}
                            placeholder="name@example.com"
                            className="w-full rounded border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-400 focus:outline-none"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="auth-password"
                            className="mb-1 block text-xs font-medium text-stone-600"
                        >
                            Password
                        </label>
                        <input
                            id="auth-password"
                            name="password"
                            type="password"
                            autoComplete={
                                mode === 'signin'
                                    ? 'current-password'
                                    : 'new-password'
                            }
                            required
                            minLength={6}
                            value={password}
                            onChange={(evt) => setPassword(evt.target.value)}
                            placeholder="Min 6 characters"
                            className="w-full rounded border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-400 focus:outline-none"
                        />
                    </div>

                    <CaptchaField
                        id="auth-captcha"
                        value={captchaInput}
                        error={captchaError}
                        refreshKey={captchaRefreshKey}
                        onChange={(val) => {
                            setCaptchaInput(val);
                            setCaptchaError(null);
                        }}
                        onTokenChange={setCaptchaToken}
                        inputClassName="min-w-32 flex-1 rounded border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-400 focus:outline-none"
                    />

                    {error && (
                        <p className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                            {error}
                        </p>
                    )}

                    <Button
                        type="submit"
                        disabled={isLoading}
                        className="w-full py-2.5 disabled:opacity-60"
                    >
                        {isLoading
                            ? 'Please wait...'
                            : mode === 'signin'
                              ? 'Sign in'
                              : 'Create account'}
                    </Button>
                </form>
            </div>
        </main>
    );
};

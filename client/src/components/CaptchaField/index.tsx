import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';

import { Button } from '@components/Button';

import type { CaptchaFieldProps } from './types';

export const CaptchaField: React.FC<CaptchaFieldProps> = ({
    id,
    value,
    error,
    refreshKey = 0,
    onChange,
    onTokenChange,
    inputClassName = 'w-36 rounded border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none',
}) => {
    const [imageDataUrl, setImageDataUrl] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const loadChallenge = useCallback(async () => {
        setIsLoading(true);
        try {
            const res = await fetch('/api/captcha');
            if (!res.ok) {
                setImageDataUrl('');
                return;
            }
            const data: { imageDataUrl: string; captchaToken: string } =
                await res.json();
            setImageDataUrl(data.imageDataUrl);
            onTokenChange(data.captchaToken);
        } catch (err) {
            setImageDataUrl('');
            console.error('Failed to load CAPTCHA:', err);
        } finally {
            setIsLoading(false);
        }
    }, [onTokenChange]);

    useEffect(() => {
        void loadChallenge();
    }, [loadChallenge, refreshKey]);

    const handleRefresh = () => {
        onChange('');
        void loadChallenge();
    };

    return (
        <>
            <label
                htmlFor={id}
                className="block text-xs font-medium text-slate-600"
            >
                CAPTCHA <span className="text-rose-500">*</span>
            </label>
            <div className="flex flex-wrap items-center gap-2">
                {imageDataUrl ? (
                    <img
                        src={imageDataUrl}
                        alt="CAPTCHA"
                        width={150}
                        height={42}
                        className="h-10.5 w-37.5 rounded border border-slate-200 select-none"
                    />
                ) : (
                    <div className="flex h-10.5 w-37.5 items-center justify-center rounded border border-slate-200 bg-slate-100 text-xs text-slate-400">
                        {isLoading ? 'Loading...' : 'Unavailable'}
                    </div>
                )}
                <Button
                    variant="unstyled"
                    onClick={handleRefresh}
                    disabled={isLoading}
                    title="Refresh CAPTCHA"
                    aria-label="Refresh CAPTCHA"
                    className="cursor-pointer border border-slate-200 bg-white p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50"
                >
                    <RefreshCw
                        className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
                        strokeWidth={1.8}
                    />
                </Button>
                <input
                    id={id}
                    name="captcha"
                    type="text"
                    required
                    autoComplete="off"
                    value={value}
                    onChange={(evt) => onChange(evt.target.value)}
                    placeholder="Enter code"
                    className={inputClassName}
                />
            </div>
            {error && <p className="text-xs text-rose-600">{error}</p>}
        </>
    );
};

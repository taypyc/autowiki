import React, { forwardRef, useId } from 'react';

import type { InputProps } from './types';

export const Input = forwardRef<HTMLInputElement, InputProps>(
    (
        {
            variant = 'default',
            id,
            label,
            error,
            containerClassName = '',
            labelClassName = '',
            className = '',
            ...props
        },
        ref
    ) => {
        const fallbackId = useId();
        const inputId = id ?? fallbackId;

        if (variant === 'unstyled') {
            return (
                <input
                    ref={ref}
                    id={inputId}
                    className={className}
                    {...props}
                />
            );
        }

        return (
            <div className="w-full">
                <div
                    className={`relative flex h-10 w-full rounded-xl ${containerClassName}`.trim()}
                >
                    <input
                        ref={ref}
                        id={inputId}
                        className={`peer w-full rounded-xl border border-black/9 bg-[#f5f5f7] px-4 text-base outline-none focus:shadow-md disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 ${className}`.trim()}
                        {...props}
                    />
                    {label && (
                        <label
                            htmlFor={inputId}
                            className={`pointer-events-none absolute -translate-y-1/2 bg-[#f5f5f7] px-2 duration-150 peer-focus:top-0 peer-focus:left-3 peer-focus:text-sky-800 top-0 left-3 text-sm text-sky-800 ${labelClassName}`.trim()}
                        >
                            {label}
                        </label>
                    )}
                </div>
                {error && (
                    <p className="mt-1 text-xs text-rose-600">{error}</p>
                )}
            </div>
        );
    }
);

Input.displayName = 'Input';

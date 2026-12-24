import React from 'react';

import type { ButtonProps, ButtonVariant } from './types';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
    default:
        'cursor-pointer rounded bg-slate-800 px-3 py-1 text-sm font-medium text-white transition hover:bg-slate-700',
    secondary:
        'cursor-pointer rounded px-3 py-1 text-sm text-slate-600 transition hover:bg-slate-100',
    unstyled: '',
};

export const Button: React.FC<ButtonProps> = ({
    variant = 'default',
    type = 'button',
    className = '',
    ...props
}) => (
    <button
        type={type}
        className={`${VARIANT_CLASSES[variant]} ${className}`.trim()}
        {...props}
    />
);

import React from 'react';

import type { ButtonProps, ButtonVariant } from './types';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
    default:
        'cursor-pointer rounded-xl bg-stone-900 px-3.5 py-1.5 text-sm font-medium text-white shadow-xs transition-[transform,background-color] duration-100 ease-out hover:bg-stone-800 active:scale-[0.97] motion-reduce:active:scale-100',
    secondary:
        'cursor-pointer rounded-xl px-3.5 py-1.5 text-sm font-medium text-stone-600 transition-[transform,background-color,color] duration-100 ease-out hover:bg-stone-200/60 hover:text-stone-900 active:scale-[0.97] motion-reduce:active:scale-100',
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

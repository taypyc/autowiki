import React from 'react';

import type { ButtonProps, ButtonVariant } from './types';

const DEFAULT_SPAN_CLASSES =
    'relative z-10 inline-flex items-center py-2 px-5 transition-colors duration-400';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
    default:
        'relative cursor-pointer overflow-hidden rounded-lg border-0 bg-linear-to-r from-[#8e2de2] to-[#4a00e0] font-[inherit] text-base font-medium text-[ghostwhite] active:scale-95 motion-reduce:active:scale-100 before:absolute before:top-0 before:-left-[10%] before:z-0 before:h-full before:w-[120%] before:bg-black before:transform-[skew(30deg)] before:transition-transform before:duration-400 before:ease-[cubic-bezier(0.3,1,0.8,1)] hover:before:transform-[translate3d(100%,0,0)]',
    secondary:
        'cursor-pointer rounded-xl px-3.5 py-1.5 text-sm font-medium text-stone-600 transition-[transform,background-color,color] duration-100 ease-out hover:bg-stone-200/60 hover:text-stone-900 active:scale-[0.97] motion-reduce:active:scale-100',
    unstyled: '',
};

export const Button: React.FC<ButtonProps> = ({
    variant = 'default',
    type = 'button',
    className = '',
    children,
    ...props
}) => (
    <button
        type={type}
        className={`${VARIANT_CLASSES[variant]} ${className}`.trim()}
        {...props}
    >
        {variant === 'default' ? (
            <span className={DEFAULT_SPAN_CLASSES}>{children}</span>
        ) : (
            children
        )}
    </button>
);

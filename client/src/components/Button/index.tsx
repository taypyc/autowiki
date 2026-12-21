import React from 'react';

export type ButtonVariant = 'default' | 'secondary';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: ButtonVariant;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
    default: 'bg-slate-800 font-medium text-white hover:bg-slate-700',
    secondary: 'text-slate-600 hover:bg-slate-100',
};

export const Button: React.FC<ButtonProps> = ({
    variant = 'default',
    type = 'button',
    className = '',
    ...props
}) => (
    <button
        type={type}
        className={`cursor-pointer rounded px-3 py-1 text-sm transition ${VARIANT_CLASSES[variant]} ${className}`.trim()}
        {...props}
    />
);

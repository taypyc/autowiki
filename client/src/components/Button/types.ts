import React from 'react';

export type ButtonVariant = 'default' | 'secondary';

export interface ButtonProps
    extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: ButtonVariant;
}

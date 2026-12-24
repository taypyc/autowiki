import React from 'react';

export type ButtonVariant = 'default' | 'secondary' | 'unstyled';

export interface ButtonProps
    extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: ButtonVariant;
}

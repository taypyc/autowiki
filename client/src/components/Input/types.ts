import React from 'react';

export type InputVariant = 'default' | 'unstyled';

export interface InputProps
    extends React.InputHTMLAttributes<HTMLInputElement> {
    variant?: InputVariant;
    label?: string;
    error?: string;
    containerClassName?: string;
    labelClassName?: string;
}

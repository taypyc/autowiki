export interface CaptchaFieldProps {
    id: string;
    value: string;
    error?: string | null;
    refreshKey?: number;
    onChange: (value: string) => void;
    onTokenChange: (token: string) => void;
    inputClassName?: string;
}

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
    id: string;
    type: ToastType;
    message: string;
    durationMs?: number;
}

export type ToastListener = (toasts: ToastMessage[]) => void;

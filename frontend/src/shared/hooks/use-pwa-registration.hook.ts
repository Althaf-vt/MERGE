import { useCallback, useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

export interface UsePwaRegistrationReturn {
    needRefresh: boolean;
    offlineReady: boolean;
    isUpdating: boolean;
    updateServiceWorker: () => Promise<void>;
    dismissPrompt: () => void;
}


// Registers the PWA Service Worker and exposes update/offline readiness state
// without leaking Workbox internals into UI components.
export function usePwaRegistration(): UsePwaRegistrationReturn {
    const [needRefresh, setNeedRefresh] = useState(false);
    const [offlineReady, setOfflineReady] = useState(false);
    const [isUpdating, setIsUpdating] = useState(false);

    const updateSwRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);
    const isMountedRef = useRef(true);

    useEffect(() => {
        isMountedRef.current = true;
        let intervalId: number | undefined;

        const updateSW = registerSW({
            immediate: true,
            onNeedRefresh() {
                if (isMountedRef.current) {
                    setNeedRefresh(true);
                }
            },
            onOfflineReady() {
                if (isMountedRef.current) {
                    setOfflineReady(true);
                }
            },
            onRegisteredSW(_swUrl, registration) {
                if (!registration) {
                    return;
                }
                intervalId = window.setInterval(() => {
                    void registration.update();
                }, UPDATE_CHECK_INTERVAL_MS);
            },
            onRegisterError(error: unknown) {
                console.error('[PWA] Service worker registration failed:', error);
            },
        });

        updateSwRef.current = updateSW;

        return () => {
            isMountedRef.current = false;
            if (intervalId !== undefined) {
                window.clearInterval(intervalId);
            }
        };
    }, []);

    const updateServiceWorker = useCallback(async () => {
        if (!updateSwRef.current) {
            return;
        }
        setIsUpdating(true);
        try {
            await updateSwRef.current(true);
        } finally {
            if (isMountedRef.current) {
                setIsUpdating(false);
            }
        }
    }, []);

    const dismissPrompt = useCallback(() => {
        setNeedRefresh(false);
        setOfflineReady(false);
    }, []);

    return {
        needRefresh,
        offlineReady,
        isUpdating,
        updateServiceWorker,
        dismissPrompt,
    };
}

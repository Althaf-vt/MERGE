import { useCallback, useEffect, useSyncExternalStore } from 'react';

interface BeforeInstallPromptEvent extends Event {
    readonly platforms: string[];
    readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
    prompt: () => Promise<void>;
}

interface NavigatorWithStandalone extends Navigator {
    standalone?: boolean;
}

interface PwaInstallSnapshot {
    deferredPrompt: BeforeInstallPromptEvent | null;
    isStandalone: boolean;
    isDismissed: boolean;
}

const DISMISS_STORAGE_KEY = 'merge_pwa_install_dismissed';

const readDismissedState = (): boolean => {
    if (typeof window === 'undefined') return false;
    try {
        return window.localStorage.getItem(DISMISS_STORAGE_KEY) === 'true';
    } catch {
        return false;
    }
};

const writeDismissedState = (): void => {
    if (typeof window === 'undefined') return;
    try {
        window.localStorage.setItem(DISMISS_STORAGE_KEY, 'true');
    } catch {
        // Ignore storage write errors in restricted browsing modes
    }
};

const detectStandalone = (): boolean => {
    if (typeof window === 'undefined') return false;
    const isMediaStandalone = window.matchMedia('(display-mode: standalone)').matches;
    const isIosStandalone = Boolean((window.navigator as NavigatorWithStandalone).standalone);
    return isMediaStandalone || isIosStandalone;
};

const detectIos = (): boolean => {
    if (typeof window === 'undefined') return false;
    const ua = window.navigator.userAgent;
    const isClassicIos = /iphone|ipad|ipod/i.test(ua);
    const isIpadOs = window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1;
    return (isClassicIos || isIpadOs) && !('MSStream' in window);
};

let snapshot: PwaInstallSnapshot = {
    deferredPrompt: null,
    isStandalone: detectStandalone(),
    isDismissed: readDismissedState(),
};

const listeners = new Set<() => void>();

const emitChange = (): void => {
    listeners.forEach((listener) => listener());
};

const updateSnapshot = (partial: Partial<PwaInstallSnapshot>): void => {
    snapshot = { ...snapshot, ...partial };
    emitChange();
};

if (typeof window !== 'undefined') {
    window.addEventListener('beforeinstallprompt', (event: Event) => {
        event.preventDefault();
        updateSnapshot({ deferredPrompt: event as BeforeInstallPromptEvent });
    });

    window.addEventListener('appinstalled', () => {
        updateSnapshot({
            deferredPrompt: null,
            isStandalone: true,
        });
    });
}

const subscribe = (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
};

const getSnapshot = (): PwaInstallSnapshot => snapshot;

export interface UsePwaInstallReturn {
    canInstall: boolean;
    isIosInstallable: boolean;
    isStandalone: boolean;
    isDismissed: boolean;
    promptInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
    dismissInstall: () => void;
}

/**
 * Captures browser PWA installability (`beforeinstallprompt`) at module scope
 * and exposes reactive install state synchronized across UI consumers.
 */
export function usePwaInstall(): UsePwaInstallReturn {
    const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const mediaQuery = window.matchMedia('(display-mode: standalone)');
        const onDisplayModeChange = () => {
            updateSnapshot({ isStandalone: detectStandalone() });
        };
        mediaQuery.addEventListener('change', onDisplayModeChange);
        return () => {
            mediaQuery.removeEventListener('change', onDisplayModeChange);
        };
    }, []);

    const promptInstall = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
        const currentPrompt = snapshot.deferredPrompt;
        if (!currentPrompt) {
            return 'unavailable';
        }
        await currentPrompt.prompt();
        const choice = await currentPrompt.userChoice;
        updateSnapshot({ deferredPrompt: null });
        return choice.outcome;
    }, []);

    const dismissInstall = useCallback(() => {
        writeDismissedState();
        updateSnapshot({ isDismissed: true });
    }, []);

    const isIosInstallable = detectIos() && !state.isStandalone;
    const canInstall = Boolean(state.deferredPrompt) && !state.isStandalone;

    return {
        canInstall,
        isIosInstallable,
        isStandalone: state.isStandalone,
        isDismissed: state.isDismissed,
        promptInstall,
        dismissInstall,
    };
}

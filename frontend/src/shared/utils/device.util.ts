interface NavigatorWithUAData extends Navigator {
    userAgentData?: {
        mobile?: boolean;
    };
}

/**
 * Detects whether the current browser is running on a mobile phone or tablet
 * rather than a desktop/laptop (even if the desktop browser window is narrow).
 */
export const isMobileDevice = (): boolean => {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') {
        return false;
    }

    const nav = navigator as NavigatorWithUAData;
    if (typeof nav.userAgentData?.mobile === 'boolean') {
        if (nav.userAgentData.mobile) {
            return true;
        }
    }

    const ua = navigator.userAgent || '';
    if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
        return true;
    }

    // iPadOS Safari in desktop mode reports Macintosh with multi-touch support
    if (navigator.maxTouchPoints > 1 && /Macintosh/i.test(ua)) {
        return true;
    }

    const hasCoarsePrimaryPointer =
        typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse) and (hover: none)').matches;
    const minScreenDimension = Math.min(window.screen?.width ?? 0, window.screen?.height ?? 0);

    return hasCoarsePrimaryPointer && minScreenDimension > 0 && minScreenDimension < 768;
};

/**
 * Returns the initial KYC camera step: skips device selection on mobile devices
 * and goes straight to live selfie capture.
 */
export const getInitialCameraStep = (): 'LIVE_SELFIE' | 'DEVICE_SELECTION' =>
    isMobileDevice() ? 'LIVE_SELFIE' : 'DEVICE_SELECTION';

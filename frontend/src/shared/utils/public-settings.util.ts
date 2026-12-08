import { PUBLIC_SETTINGS_DEFAULTS } from '../constants/public-settings.constant';
import type { PublicSettingsDto } from '../types/public-settings.types';

export const getPlatformName = (publicSettings: PublicSettingsDto | null): string =>
    publicSettings?.platformName?.trim() || PUBLIC_SETTINGS_DEFAULTS.PLATFORM_NAME;

export const resolveBrandLogo = (
    publicSettings: PublicSettingsDto | null,
    failedLogoUrl: string | null,
    fallbackLogo: string,
): { customLogoUrl: string; isCustomLogo: boolean; logoSrc: string } => {
    const customLogoUrl = publicSettings?.logoUrl?.trim() || '';
    const isCustomLogo = Boolean(customLogoUrl && failedLogoUrl !== customLogoUrl);
    return {
        customLogoUrl,
        isCustomLogo,
        logoSrc: isCustomLogo ? customLogoUrl : fallbackLogo,
    };
};

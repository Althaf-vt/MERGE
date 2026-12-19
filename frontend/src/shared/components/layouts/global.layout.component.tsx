import '../../styles/member-theme.css';
import styles from './global.layout.module.css';
import { Outlet } from 'react-router-dom';
import { usePublicSettings } from '../../hooks/use-public-settings.hook';
import { TopNav } from '../../navigation/top-nav.component';
import { getPlatformName } from '../../utils/public-settings.util';

export const GlobalLayout = () => {
    const { publicSettings } = usePublicSettings();

    const platformName = getPlatformName(publicSettings);
    const platformDescription = publicSettings?.platformDescription?.trim();
    const supportEmail = publicSettings?.supportEmail?.trim();
    const contactPhone = publicSettings?.contactPhone?.trim();
    const contactAddress = publicSettings?.contactAddress?.trim();
    const helpCenterUrl = publicSettings?.helpCenterUrl?.trim();
    const privacyPolicyUrl = publicSettings?.privacyPolicyUrl?.trim();
    const termsOfServiceUrl = publicSettings?.termsOfServiceUrl?.trim();
    const hasFooterLinks = Boolean(
        platformDescription ||
        supportEmail ||
        contactPhone ||
        contactAddress ||
        helpCenterUrl ||
        privacyPolicyUrl ||
        termsOfServiceUrl,
    );

    return (
        <div className={'member-portal-root ' + styles.shell}>
            <a href="#member-content" className="portal-skip-link">
                Skip to content
            </a>
            <TopNav />
            {/* The Outlet renders whatever the current route matches */}
            <main id="member-content" className={styles.main} tabIndex={-1}>
                <Outlet />
            </main>
            {hasFooterLinks && (
                <footer className={styles.footer}>
                    <span>{platformName}</span>
                    {platformDescription && <span>{platformDescription}</span>}
                    {helpCenterUrl && (
                        <a href={helpCenterUrl} target="_blank" rel="noopener noreferrer">
                            Help Center
                        </a>
                    )}
                    {privacyPolicyUrl && (
                        <a href={privacyPolicyUrl} target="_blank" rel="noopener noreferrer">
                            Privacy Policy
                        </a>
                    )}
                    {termsOfServiceUrl && (
                        <a href={termsOfServiceUrl} target="_blank" rel="noopener noreferrer">
                            Terms of Service
                        </a>
                    )}
                    {supportEmail && <a href={`mailto:${supportEmail}`}>{supportEmail}</a>}
                    {contactPhone && <a href={`tel:${contactPhone}`}>{contactPhone}</a>}
                    {contactAddress && <span>{contactAddress}</span>}
                </footer>
            )}
        </div>
    );
};

import { Outlet, useLocation } from 'react-router-dom';
import { KnowledgeChatPanel } from '../../../features/knowledge-chat/components/KnowledgeChatPanel';
import { APP_ROUTES } from '../../constants/app-routes.constant';
import { usePublicSettings } from '../../hooks/use-public-settings.hook';
import { TopNav } from '../../navigation/top-nav.component';
import { getPlatformName } from '../../utils/public-settings.util';

export const GlobalLayout = () => {
    const { pathname } = useLocation();
    const { publicSettings } = usePublicSettings();

    const isFixedViewportRoute =
        pathname === APP_ROUTES.APP.DISCOVERY ||
        pathname.startsWith(APP_ROUTES.APP.MESSAGES) ||
        pathname === APP_ROUTES.APP.CASTING_DIRECTOR;

    const isPublicFooterRoute =
        pathname === APP_ROUTES.PUBLIC.LANDING ||
        pathname === APP_ROUTES.PUBLIC.LOGIN ||
        pathname === APP_ROUTES.PUBLIC.REGISTER ||
        pathname === APP_ROUTES.PUBLIC.FORGOT_PASSWORD ||
        pathname === APP_ROUTES.PUBLIC.MOBILE_HANDOFF ||
        pathname === APP_ROUTES.SUPPORT.APPEAL;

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
        <div
            style={{
                display: 'flex',
                flexDirection: 'column',
                ...(isFixedViewportRoute ? { height: '100dvh', overflow: 'hidden' } : { minHeight: '100dvh' }),
            }}
        >
            <TopNav />
            {/* The Outlet renders whatever the current route matches */}
            <main
                style={{
                    flex: 1,
                    minHeight: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    ...(isFixedViewportRoute ? { overflow: 'hidden' } : {}),
                }}
            >
                <Outlet />
            </main>
            {hasFooterLinks && isPublicFooterRoute && (
                <footer
                    style={{
                        padding: '0.85rem 1.5rem',
                        borderTop: '1px solid #f3f4f6',
                        display: 'flex',
                        flexWrap: 'wrap',
                        justifyContent: 'center',
                        alignItems: 'center',
                        gap: '1.25rem',
                        fontSize: '0.8125rem',
                        color: '#6b7280',
                        backgroundColor: '#ffffff',
                    }}
                >
                    <span>{platformName}</span>
                    {platformDescription && <span style={{ color: '#6b7280' }}>{platformDescription}</span>}
                    {helpCenterUrl && (
                        <a
                            href={helpCenterUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: '#4b5563', textDecoration: 'none' }}
                        >
                            Help Center
                        </a>
                    )}
                    {privacyPolicyUrl && (
                        <a
                            href={privacyPolicyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: '#4b5563', textDecoration: 'none' }}
                        >
                            Privacy Policy
                        </a>
                    )}
                    {termsOfServiceUrl && (
                        <a
                            href={termsOfServiceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: '#4b5563', textDecoration: 'none' }}
                        >
                            Terms of Service
                        </a>
                    )}
                    {supportEmail && (
                        <a href={`mailto:${supportEmail}`} style={{ color: '#6d28d9', textDecoration: 'none' }}>
                            {supportEmail}
                        </a>
                    )}
                    {contactPhone && (
                        <a href={`tel:${contactPhone}`} style={{ color: '#4b5563', textDecoration: 'none' }}>
                            {contactPhone}
                        </a>
                    )}
                    {contactAddress && <span style={{ color: '#6b7280' }}>{contactAddress}</span>}
                </footer>
            )}
            <KnowledgeChatPanel />
        </div>
    );
};

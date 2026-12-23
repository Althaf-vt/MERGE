import { Outlet } from 'react-router-dom';
import { KnowledgeChatPanel } from '../../../features/knowledge-chat/components/KnowledgeChatPanel';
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
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
            <TopNav />
            {/* The Outlet renders whatever the current route matches */}
            <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                <Outlet />
            </main>
            {hasFooterLinks && (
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

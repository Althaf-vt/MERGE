import React from 'react';
import styles from './auth.layout.module.css';
import type { AuthLayoutProps } from '../../types/ui.types';
import { usePublicSettings } from '../../hooks/use-public-settings.hook';
import { getPlatformName } from '../../utils/public-settings.util';

export const AuthLayout: React.FC<AuthLayoutProps> = ({ children }) => {
    const { publicSettings } = usePublicSettings();
    const platformName = getPlatformName(publicSettings);

    return (
        <div className={styles.layoutContainer}>
            <section className={styles.mainContent} aria-label={`${platformName} authentication`}>
                {children}
            </section>
        </div>
    );
};

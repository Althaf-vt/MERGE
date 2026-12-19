import React from 'react';
import styles from './admin-auth.layout.module.css';
import LogoIcon from '../../../../assets/logos/merge-logo-icon.svg';
import type { AdminAuthLayoutProps } from '../types';
import { useDocumentTitle } from '../../../../shared/hooks/use-document-title.hook';
import '../../../../shared/admin/styles/admin-global.css';

export const AdminAuthLayout: React.FC<AdminAuthLayoutProps> = ({ children }) => {
    useDocumentTitle('Sign in and recovery | MERGE Admin');

    return (
        <main className={`${styles.layoutContainer} admin-portal-root`} data-theme="dark">
            <div className={styles.gridOverlay} aria-hidden="true" />
            <div className={styles.entry}>
                <div className={styles.brand}>
                    <img src={LogoIcon} alt="" className={styles.brandBadge} />
                    <span>MERGE Admin</span>
                </div>
                <div className={styles.authWrapper}>{children}</div>
            </div>
        </main>
    );
};

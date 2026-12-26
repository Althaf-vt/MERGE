import React from 'react';
import styles from './page-header.module.css';

export interface PageHeaderProps {
    title: string;
    subtitle?: string;
    badge?: React.ReactNode;
    actions?: React.ReactNode;
    inlineActions?: boolean;
    className?: string;
}

/**
 * Standardized user-portal page header ensuring consistent top-nav clearance,
 * left-aligned title scale, and responsive right-side action placement.
 */
export const PageHeader: React.FC<PageHeaderProps> = ({
    title,
    subtitle,
    badge,
    actions,
    inlineActions = false,
    className,
}) => {
    const headerClass = [styles.pageHeader, inlineActions ? styles.inlineActions : '', className]
        .filter(Boolean)
        .join(' ');

    return (
        <header className={headerClass}>
            <div className={styles.titleGroup}>
                <div className={styles.titleRow}>
                    <h1 className={styles.title}>{title}</h1>
                    {badge && <div className={styles.badgeSlot}>{badge}</div>}
                </div>
                {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
            </div>
            {actions && <div className={styles.actions}>{actions}</div>}
        </header>
    );
};

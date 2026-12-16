import React from 'react';
import type { CreditStoreCatalogProps } from '../../types/billing.types';
import { CreditPackCard } from '../hub/credit-pack-card.component';
import { usePublicSettings } from '../../../../shared/hooks/use-public-settings.hook';
import styles from './credit-store-catalog.module.css';

export const CreditStoreCatalog: React.FC<CreditStoreCatalogProps> = ({
    packs = [],
    selectedPackId,
    onSelectPack,
    isLoading = false,
    title = 'Buy Credits',
    subtitle = 'Bypass the algorithmic queue with Priority Introductions directly to member inboxes.',
}) => {
    const { publicSettings } = usePublicSettings();
    const priorityCreditsEnabled = publicSettings?.priorityCreditsEnabled ?? true;
    const allowCreditPurchases = publicSettings?.allowCreditPurchases ?? true;

    if (!priorityCreditsEnabled) {
        return null;
    }

    if (!allowCreditPurchases) {
        return (
            <div className={styles.container}>
                <div className={styles.header}>
                    <h3 className={styles.title}>{title}</h3>
                    <p className={styles.subtitle}>{subtitle}</p>
                </div>
                <div className={styles.emptyState}>
                    Credit pack purchases are currently paused. Your existing credit balance remains available to use.
                </div>
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className={styles.container}>
                <div className={styles.header}>
                    <h3 className={styles.title}>{title}</h3>
                    <p className={styles.subtitle}>{subtitle}</p>
                </div>
                <div className={styles.grid}>
                    <div className={styles.skeletonCard} />
                    <div className={styles.skeletonCard} />
                    <div className={styles.skeletonCard} />
                </div>
            </div>
        );
    }

    if (packs.length === 0) {
        return (
            <div className={styles.container}>
                <div className={styles.header}>
                    <h3 className={styles.title}>{title}</h3>
                    <p className={styles.subtitle}>{subtitle}</p>
                </div>
                <div className={styles.emptyState}>
                    No credit packs available at this time. Please check back later.
                </div>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <h3 className={styles.title}>{title}</h3>
                <p className={styles.subtitle}>{subtitle}</p>
            </div>

            <div className={styles.grid}>
                {packs.map((pack) => (
                    <CreditPackCard
                        key={pack.id}
                        pack={pack}
                        isSelected={selectedPackId === pack.id}
                        onSelect={onSelectPack}
                    />
                ))}
            </div>
        </div>
    );
};

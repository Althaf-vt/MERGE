import React from 'react';
import { Skeleton, type SkeletonTone } from './skeleton.component';
import styles from './skeleton-presets.module.css';

export interface SkeletonListProps {
    count?: number;
    tone?: SkeletonTone;
    showAvatar?: boolean;
    showTrailing?: boolean;
    className?: string;
}

/**
 * Responsive list-row skeleton (conversations, notifications, support tickets).
 */
export const SkeletonList: React.FC<SkeletonListProps> = ({
    count = 5,
    tone = 'neutral',
    showAvatar = true,
    showTrailing = true,
    className = '',
}) => {
    return (
        <div
            className={`${styles.listStack} ${className}`.trim()}
            role="status"
            aria-busy="true"
            aria-label="Loading list"
        >
            {Array.from({ length: count }).map((_, index) => (
                <div key={index} className={styles.listRow}>
                    {showAvatar && <Skeleton variant="circular" tone={tone} className={styles.listAvatar} />}
                    <div className={styles.listRowBody}>
                        <Skeleton variant="text" tone={tone} width={index % 2 === 0 ? '48%' : '62%'} height={14} />
                        <Skeleton variant="text" tone={tone} width={index % 2 === 0 ? '82%' : '68%'} height={12} />
                    </div>
                    {showTrailing && (
                        <div className={styles.listRowMeta}>
                            <Skeleton variant="text" tone={tone} width={38} height={10} />
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
};

export interface SkeletonCardGridProps {
    count?: number;
    tone?: SkeletonTone;
    showAction?: boolean;
    className?: string;
}

/**
 * Responsive card grid skeleton (2 columns on small mobile, auto-fill on tablet/desktop).
 */
export const SkeletonCardGrid: React.FC<SkeletonCardGridProps> = ({
    count = 6,
    tone = 'brand',
    showAction = true,
    className = '',
}) => {
    return (
        <div
            className={`${styles.cardGrid} ${className}`.trim()}
            role="status"
            aria-busy="true"
            aria-label="Loading cards"
        >
            {Array.from({ length: count }).map((_, index) => (
                <div key={index} className={styles.card}>
                    <Skeleton variant="rectangular" tone={tone} className={styles.cardMedia} />
                    <div className={styles.cardBody}>
                        <Skeleton variant="text" tone={tone} width="58%" height={16} />
                        <Skeleton variant="text" tone={tone} width="40%" height={12} />
                        {showAction && (
                            <div className={styles.cardFooter}>
                                <Skeleton
                                    variant="rounded"
                                    tone={tone}
                                    width={34}
                                    height={34}
                                    style={{ borderRadius: '9999px' }}
                                />
                                <Skeleton
                                    variant="rounded"
                                    tone={tone}
                                    width="100%"
                                    height={34}
                                    style={{ borderRadius: '9999px', flex: 1 }}
                                />
                            </div>
                        )}
                    </div>
                </div>
            ))}
        </div>
    );
};

export interface SkeletonMessageThreadProps {
    count?: number;
    tone?: SkeletonTone;
    className?: string;
}

const THREAD_PATTERN = [
    { outgoing: false, width: '64%', height: 42 },
    { outgoing: true, width: '54%', height: 38 },
    { outgoing: false, width: '72%', height: 54 },
    { outgoing: true, width: '48%', height: 38 },
    { outgoing: false, width: '58%', height: 40 },
    { outgoing: true, width: '62%', height: 46 },
];

/**
 * Responsive alternating chat message bubble skeleton.
 */
export const SkeletonMessageThread: React.FC<SkeletonMessageThreadProps> = ({
    count = 6,
    tone = 'neutral',
    className = '',
}) => {
    return (
        <div
            className={`${styles.threadList} ${className}`.trim()}
            role="status"
            aria-busy="true"
            aria-label="Loading messages"
        >
            {Array.from({ length: count }).map((_, index) => {
                const pattern = THREAD_PATTERN[index % THREAD_PATTERN.length];
                return (
                    <div
                        key={index}
                        className={`${styles.bubbleRow} ${pattern.outgoing ? styles.bubbleRowOutgoing : ''}`.trim()}
                    >
                        <div
                            className={`${styles.bubbleBlock} ${pattern.outgoing ? styles.bubbleBlockOutgoing : ''}`.trim()}
                        >
                            <Skeleton
                                variant="rounded"
                                tone={pattern.outgoing ? 'brand' : tone}
                                width={pattern.width}
                                height={pattern.height}
                                style={{ borderRadius: '18px' }}
                            />
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

export interface SkeletonDetailLayoutProps {
    tone?: SkeletonTone;
    className?: string;
}

/**
 * Responsive two-column detail/profile skeleton (stacks cleanly below 860px).
 */
export const SkeletonDetailLayout: React.FC<SkeletonDetailLayoutProps> = ({ tone = 'neutral', className = '' }) => {
    return (
        <div
            className={`${styles.detailGrid} ${className}`.trim()}
            role="status"
            aria-busy="true"
            aria-label="Loading details"
        >
            <Skeleton variant="rounded" tone={tone} className={styles.detailMedia} style={{ borderRadius: '22px' }} />
            <div className={styles.detailColumn}>
                <Skeleton variant="text" tone={tone} width="45%" height={28} />
                <Skeleton variant="text" tone={tone} width="32%" height={14} />
                <div className={styles.detailChipsRow}>
                    <Skeleton
                        variant="rounded"
                        tone="brand"
                        width={96}
                        height={28}
                        style={{ borderRadius: '9999px' }}
                    />
                    <Skeleton variant="rounded" tone={tone} width={76} height={28} style={{ borderRadius: '9999px' }} />
                    <Skeleton variant="rounded" tone={tone} width={88} height={28} style={{ borderRadius: '9999px' }} />
                </div>
                <Skeleton variant="rounded" tone={tone} width="100%" height={132} style={{ borderRadius: '20px' }} />
                <Skeleton variant="rounded" tone={tone} width="100%" height={116} style={{ borderRadius: '20px' }} />
            </div>
        </div>
    );
};

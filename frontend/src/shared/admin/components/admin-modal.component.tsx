import React, { useId, useLayoutEffect, useRef } from 'react';
import styles from './admin-modal.module.css';
import type { AdminModalProps } from '../types/admin-ui.types';

export const AdminModal: React.FC<AdminModalProps> = ({
    isOpen = true,
    onClose,
    title,
    subtitle,
    headerContent,
    showCloseButton = true,
    size = 'md',
    maxWidth,
    className = '',
    contentClassName = '',
    children,
}) => {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const titleId = useId();
    const subtitleId = useId();

    useLayoutEffect(() => {
        const dialog = dialogRef.current;
        if (!isOpen || !dialog) return;

        const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        dialog.showModal();
        (dialog.querySelector<HTMLElement>('[data-dialog-title]') ?? panelRef.current)?.focus({ preventScroll: true });

        return () => {
            dialog.close();
            if (
                trigger?.isConnected &&
                (document.activeElement === document.body || dialog.contains(document.activeElement))
            ) {
                trigger.focus({ preventScroll: true });
            }
        };
    }, [isOpen]);

    if (!isOpen) return null;

    const sizeClass = { sm: styles.sizeSm, md: styles.sizeMd, lg: styles.sizeLg, xl: styles.sizeXl }[size];
    const hasHeader = Boolean(title || subtitle || headerContent || showCloseButton);

    return (
        <dialog
            ref={dialogRef}
            className={`${styles.overlay} ${className}`.trim()}
            aria-labelledby={title ? titleId : undefined}
            aria-label={title ? undefined : 'Administrator dialog'}
            aria-describedby={subtitle ? subtitleId : undefined}
            onKeyDown={(event) => {
                if (event.key !== 'Escape' || event.defaultPrevented) return;
                event.preventDefault();
                event.stopPropagation();
                onClose();
            }}
            onCancel={(event) => {
                event.preventDefault();
                event.stopPropagation();
                onClose();
            }}
            onClick={(event) => {
                event.stopPropagation();
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div
                ref={panelRef}
                className={`${styles.modal} ${sizeClass} ${contentClassName}`.trim()}
                style={maxWidth ? { maxWidth } : undefined}
                tabIndex={-1}
            >
                {hasHeader && (
                    <header className={styles.header}>
                        <div className={styles.titleWrapper}>
                            {typeof title === 'string' ? (
                                <h2 className={styles.title} id={titleId} data-dialog-title tabIndex={-1}>
                                    {title}
                                </h2>
                            ) : title ? (
                                <div className={styles.title} id={titleId} data-dialog-title tabIndex={-1}>
                                    {title}
                                </div>
                            ) : null}
                            {subtitle && (
                                <div className={styles.subtitle} id={subtitleId}>
                                    {subtitle}
                                </div>
                            )}
                            {headerContent}
                        </div>
                        {showCloseButton && (
                            <button
                                type="button"
                                onClick={onClose}
                                className={styles.closeBtn}
                                aria-label="Close dialog"
                            >
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                    <path
                                        d="m6 6 12 12M18 6 6 18"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                    />
                                </svg>
                            </button>
                        )}
                    </header>
                )}
                {children}
            </div>
        </dialog>
    );
};

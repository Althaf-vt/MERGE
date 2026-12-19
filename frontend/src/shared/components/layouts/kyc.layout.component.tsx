import React from 'react';
import { useAppSelector } from '../../../app/hooks';
import styles from './kyc.layout.module.css';
import type { KycLayoutProps } from '../../types/ui.types';

export const KycLayout: React.FC<KycLayoutProps> = ({ children }) => {
    const currentStep = useAppSelector((state) => state.kyc.currentStep);

    const getProgress = () => {
        switch (currentStep) {
            case 'DOCUMENT_UPLOAD':
                return '15%';
            case 'DOCUMENT_SUCCESS':
                return '30%';
            case 'DEVICE_SELECTION':
                return '45%';
            case 'LIVE_SELFIE':
                return '60%';
            case 'LIVENESS_CHALLENGE':
                return '75%';
            case 'REVIEW_VERIFICATION':
                return '90%';
            case 'SUCCESS':
                return '100%';
            default:
                return '0%';
        }
    };

    const progress = getProgress();

    return (
        <div className={styles.layoutContainer}>
            <div
                className={styles.progressContainer}
                role="progressbar"
                aria-label="Identity verification progress"
                aria-valuenow={Number.parseInt(progress, 10)}
            >
                <div className={styles.progressBar} style={{ width: progress }} />
            </div>

            <div className={styles.mainContent}>{children}</div>
        </div>
    );
};

import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useCreateReportMutation } from '../api/reports.api';
import {
    REPORT_POLICY,
    REPORT_REASON_OPTIONS,
    REPORT_SOURCE_LABELS,
    isReportDescriptionRequired,
} from '../constants/report.constants';
import type { CreateReportResponseDto, ReportReason, ReportSource } from '../types/report.types';
import styles from './report-user-modal.module.css';

export interface ReportUserModalProps {
    isOpen: boolean;
    reportedUserId: string;
    reportedUserName: string;
    source: ReportSource;
    sourceRefId?: string;
    onClose: () => void;
    onSubmitted?: (result: CreateReportResponseDto) => void;
}

const extractApiErrorMessage = (error: unknown, fallback: string): string => {
    if (error && typeof error === 'object' && 'data' in error) {
        const data = (error as { data?: { error?: { message?: string }; message?: string } }).data;
        if (data?.error?.message) {
            return data.error.message;
        }
        if (data?.message) {
            return data.message;
        }
    }
    return fallback;
};

export const ReportUserModal = (props: ReportUserModalProps) => {
    if (!props.isOpen) {
        return null;
    }

    const modalKey = `${props.reportedUserId}:${props.source}:${props.sourceRefId ?? ''}`;
    return <ReportUserModalContent key={modalKey} {...props} />;
};

const ReportUserModalContent = ({
    isOpen,
    reportedUserId,
    reportedUserName,
    source,
    sourceRefId,
    onClose,
    onSubmitted,
}: ReportUserModalProps) => {
    const titleId = useId();
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const [reason, setReason] = useState<ReportReason>('HARASSMENT_OR_HATE');
    const [description, setDescription] = useState('');
    const [evidenceFiles, setEvidenceFiles] = useState<File[]>([]);
    const [blockUser, setBlockUser] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [submittedResult, setSubmittedResult] = useState<CreateReportResponseDto | null>(null);

    const [createReport, { isLoading }] = useCreateReportMutation();

    const descriptionRequired = isReportDescriptionRequired(source, reason);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && isOpen && !isLoading) {
                onClose();
            }
        };

        if (isOpen) {
            window.addEventListener('keydown', handleKeyDown);
        }
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, isLoading, onClose]);

    const handleFileChange = (files: FileList | null) => {
        if (!files || files.length === 0) {
            return;
        }

        setFormError(null);
        const nextFiles = [...evidenceFiles];

        for (const file of Array.from(files)) {
            if (nextFiles.length >= REPORT_POLICY.MAX_EVIDENCE_PER_REPORT) {
                setFormError(`You can attach up to ${REPORT_POLICY.MAX_EVIDENCE_PER_REPORT} evidence images.`);
                break;
            }
            if (!(REPORT_POLICY.ALLOWED_EVIDENCE_MIME_TYPES as readonly string[]).includes(file.type)) {
                setFormError('Only JPEG, PNG, and WebP images are supported as evidence.');
                continue;
            }
            if (file.size > REPORT_POLICY.MAX_EVIDENCE_SIZE_BYTES) {
                setFormError(
                    `Each evidence image must be ${REPORT_POLICY.MAX_EVIDENCE_SIZE_BYTES / (1024 * 1024)} MiB or less.`,
                );
                continue;
            }
            nextFiles.push(file);
        }

        setEvidenceFiles(nextFiles);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleRemoveFile = (indexToRemove: number) => {
        setEvidenceFiles((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setFormError(null);

        const trimmedDescription = description.trim();
        if (descriptionRequired && trimmedDescription.length < REPORT_POLICY.DESCRIPTION_MIN_LENGTH) {
            setFormError(
                `Please provide at least ${REPORT_POLICY.DESCRIPTION_MIN_LENGTH} characters describing what happened.`,
            );
            return;
        }

        if (trimmedDescription.length > 0 && trimmedDescription.length < REPORT_POLICY.DESCRIPTION_MIN_LENGTH) {
            setFormError(
                `If provided, details must be at least ${REPORT_POLICY.DESCRIPTION_MIN_LENGTH} characters long.`,
            );
            return;
        }

        try {
            const response = await createReport({
                reportedUserId,
                source,
                sourceRefId,
                reason,
                description: trimmedDescription.length > 0 ? trimmedDescription : undefined,
                blockUser,
                evidenceFiles: evidenceFiles.length > 0 ? evidenceFiles : undefined,
            }).unwrap();

            if (response.data) {
                setSubmittedResult(response.data);
                onSubmitted?.(response.data);
            } else {
                setFormError('Report submission returned an empty response. Please try again.');
            }
        } catch (error: unknown) {
            setFormError(extractApiErrorMessage(error, 'Unable to submit report right now. Please try again.'));
        }
    };

    return (
        <div
            className={styles.modalOverlay}
            onClick={() => {
                if (!isLoading) {
                    onClose();
                }
            }}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
        >
            <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
                <div className={styles.modalHeader}>
                    <div className={styles.headerLeft}>
                        <div className={styles.headerIcon} aria-hidden="true">
                            <svg
                                width="20"
                                height="20"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                                <line x1="12" y1="8" x2="12" y2="12" />
                                <line x1="12" y1="16" x2="12.01" y2="16" />
                            </svg>
                        </div>
                        <div className={styles.headerText}>
                            <div className={styles.titleRow}>
                                <h3 id={titleId} className={styles.title}>
                                    Report {reportedUserName}
                                </h3>
                                <span className={styles.sourceBadge}>{REPORT_SOURCE_LABELS[source]}</span>
                            </div>
                            <p className={styles.subtitle}>
                                Reports are confidential and reviewed by our Trust &amp; Safety team.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        className={styles.closeButton}
                        onClick={onClose}
                        disabled={isLoading}
                        aria-label="Close report dialog"
                    >
                        <svg
                            width="20"
                            height="20"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>
                </div>

                {submittedResult ? (
                    <>
                        <div className={styles.successBody}>
                            <div className={styles.successIcon} aria-hidden="true">
                                <svg
                                    width="24"
                                    height="24"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <polyline points="20 6 9 17 4 12" />
                                </svg>
                            </div>
                            <h4 className={styles.successTitle}>
                                {submittedResult.appendedToExisting
                                    ? 'Evidence Added to Your Open Report'
                                    : 'Report Submitted'}
                            </h4>
                            <span className={styles.reportCodePill}>{submittedResult.report.reportCode}</span>
                            <p className={styles.successText}>
                                Thank you for helping keep MERGE safe. Our moderation team will review this report.
                                {submittedResult.blockedUser ? ` ${reportedUserName} has also been blocked.` : ''}
                            </p>
                        </div>
                        <div className={styles.modalFooter}>
                            <button type="button" className={styles.doneButton} onClick={onClose}>
                                Done
                            </button>
                        </div>
                    </>
                ) : (
                    <form className={styles.form} onSubmit={handleSubmit}>
                        <div className={styles.modalBody}>
                            {formError && (
                                <div className={styles.errorBanner} role="alert">
                                    {formError}
                                </div>
                            )}

                            <div className={styles.fieldGroup}>
                                <span className={styles.fieldLabel}>Reason for reporting</span>
                                <div className={styles.reasonList} role="radiogroup" aria-label="Reason for reporting">
                                    {REPORT_REASON_OPTIONS.map((option) => {
                                        const isSelected = reason === option.value;
                                        return (
                                            <label
                                                key={option.value}
                                                className={`${styles.reasonOption} ${isSelected ? styles.reasonOptionSelected : ''}`}
                                            >
                                                <input
                                                    type="radio"
                                                    name="reportReason"
                                                    value={option.value}
                                                    checked={isSelected}
                                                    onChange={() => setReason(option.value)}
                                                    disabled={isLoading}
                                                    className={styles.reasonRadio}
                                                />
                                                <span className={styles.reasonContent}>
                                                    <span className={styles.reasonTitle}>{option.label}</span>
                                                    <span className={styles.reasonDescription}>
                                                        {option.description}
                                                    </span>
                                                </span>
                                            </label>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className={styles.fieldGroup}>
                                <div className={styles.fieldLabelRow}>
                                    <label htmlFor="report-description" className={styles.fieldLabel}>
                                        Additional details{' '}
                                        {descriptionRequired ? (
                                            <span className={styles.requiredBadge}>(Required)</span>
                                        ) : (
                                            <span className={styles.fieldHint}>(Optional)</span>
                                        )}
                                    </label>
                                    <span className={styles.fieldHint}>
                                        {description.length}/{REPORT_POLICY.DESCRIPTION_MAX_LENGTH}
                                    </span>
                                </div>
                                <textarea
                                    id="report-description"
                                    className={styles.textarea}
                                    placeholder={
                                        descriptionRequired
                                            ? 'Please describe what happened (at least 5 characters)...'
                                            : 'Share any helpful context (optional, or at least 5 characters)...'
                                    }
                                    value={description}
                                    onChange={(e) => {
                                        if (e.target.value.length <= REPORT_POLICY.DESCRIPTION_MAX_LENGTH) {
                                            setDescription(e.target.value);
                                        }
                                    }}
                                    maxLength={REPORT_POLICY.DESCRIPTION_MAX_LENGTH}
                                    disabled={isLoading}
                                />
                            </div>

                            <div className={styles.fieldGroup}>
                                <div className={styles.fieldLabelRow}>
                                    <span className={styles.fieldLabel}>
                                        Screenshots / Evidence <span className={styles.fieldHint}>(Optional)</span>
                                    </span>
                                    <span className={styles.fieldHint}>
                                        {evidenceFiles.length}/{REPORT_POLICY.MAX_EVIDENCE_PER_REPORT} images
                                    </span>
                                </div>
                                <div className={styles.uploadRow}>
                                    <button
                                        type="button"
                                        className={styles.uploadButton}
                                        onClick={() => fileInputRef.current?.click()}
                                        disabled={
                                            isLoading || evidenceFiles.length >= REPORT_POLICY.MAX_EVIDENCE_PER_REPORT
                                        }
                                    >
                                        Attach screenshots (JPEG, PNG, WebP)
                                    </button>
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept={REPORT_POLICY.ALLOWED_EVIDENCE_MIME_TYPES.join(',')}
                                        multiple
                                        className={styles.hiddenInput}
                                        onChange={(e) => handleFileChange(e.target.files)}
                                    />
                                </div>
                                {evidenceFiles.length > 0 && (
                                    <div className={styles.fileChips}>
                                        {evidenceFiles.map((file, index) => (
                                            <span key={`${file.name}-${index}`} className={styles.fileChip}>
                                                <span className={styles.fileChipName}>{file.name}</span>
                                                <button
                                                    type="button"
                                                    className={styles.fileRemoveButton}
                                                    onClick={() => handleRemoveFile(index)}
                                                    aria-label={`Remove ${file.name}`}
                                                    disabled={isLoading}
                                                >
                                                    ×
                                                </button>
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <label className={styles.blockCheckboxRow}>
                                <input
                                    type="checkbox"
                                    checked={blockUser}
                                    onChange={(e) => setBlockUser(e.target.checked)}
                                    disabled={isLoading}
                                    className={styles.blockCheckbox}
                                />
                                <span className={styles.blockLabel}>
                                    Also block <strong>{reportedUserName}</strong> so they can no longer message or
                                    interact with me.
                                </span>
                            </label>
                        </div>

                        <div className={styles.modalFooter}>
                            <button
                                type="button"
                                className={styles.cancelButton}
                                onClick={onClose}
                                disabled={isLoading}
                            >
                                Cancel
                            </button>
                            <button type="submit" className={styles.submitButton} disabled={isLoading}>
                                {isLoading ? 'Submitting...' : 'Submit Report'}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
};

import React, { useEffect, useRef, useState } from 'react';
import { AdminModal } from '../../../../shared/admin/components/admin-modal.component';
import {
    KNOWLEDGE_ACCESS_GROUPS_BY_AUDIENCE,
    KNOWLEDGE_AUDIENCE_OPTIONS,
    KNOWLEDGE_DOCUMENT_ACCEPT_EXTENSIONS,
    KNOWLEDGE_DOCUMENT_MAX_BYTES,
} from '../constants/knowledge-documents.constants';
import type {
    KnowledgeAudience,
    KnowledgeDocumentItemDto,
    ReplaceKnowledgeDocumentPayload,
    UploadKnowledgeDocumentPayload,
} from '../types/knowledge-documents.types';
import styles from './KnowledgeDocumentFormModal.module.css';

interface KnowledgeDocumentFormModalProps {
    readonly isOpen: boolean;
    readonly replaceTarget: KnowledgeDocumentItemDto | null;
    readonly isSubmitting: boolean;
    readonly errorMessage: string | null;
    readonly onClose: () => void;
    readonly onUpload: (payload: UploadKnowledgeDocumentPayload) => Promise<void>;
    readonly onReplace: (payload: ReplaceKnowledgeDocumentPayload) => Promise<void>;
}

interface SelectOption {
    readonly value: string;
    readonly label: string;
}

interface ThemedSelectProps {
    readonly id: string;
    readonly label: string;
    readonly value: string;
    readonly options: readonly SelectOption[];
    readonly disabled?: boolean;
    readonly onChange: (value: string) => void;
}

const ThemedSelect: React.FC<ThemedSelectProps> = ({ id, label, value, options, disabled = false, onChange }) => {
    const [open, setOpen] = useState(false);
    const wrapperRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (!open) return;
        const handleOutside = (event: MouseEvent) => {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setOpen(false);
            }
        };
        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.stopPropagation();
                setOpen(false);
            }
        };
        document.addEventListener('mousedown', handleOutside);
        window.addEventListener('keydown', handleEscape, true);
        return () => {
            document.removeEventListener('mousedown', handleOutside);
            window.removeEventListener('keydown', handleEscape, true);
        };
    }, [open]);

    const selected = options.find((opt) => opt.value === value);

    return (
        <div ref={wrapperRef} className={styles.selectWrapper}>
            <button
                id={id}
                type="button"
                className={`${styles.selectTrigger} ${open ? styles.selectTriggerOpen : ''}`}
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-label={label}
                disabled={disabled}
                onClick={() => setOpen((prev) => !prev)}
            >
                <span className={styles.selectValue}>{selected?.label ?? value}</span>
                <svg
                    aria-hidden="true"
                    className={`${styles.chevron} ${open ? styles.chevronOpen : ''}`}
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                >
                    <polyline points="6 9 12 15 18 9" />
                </svg>
            </button>

            {open && (
                <div className={styles.dropdownMenu} role="listbox" aria-labelledby={id}>
                    {options.map((opt) => {
                        const isSelected = opt.value === value;
                        return (
                            <button
                                key={opt.value}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                className={`${styles.dropdownOption} ${isSelected ? styles.dropdownOptionSelected : ''}`}
                                onClick={() => {
                                    onChange(opt.value);
                                    setOpen(false);
                                }}
                            >
                                <span>{opt.label}</span>
                                {isSelected && (
                                    <svg
                                        aria-hidden="true"
                                        width="13"
                                        height="13"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2.5"
                                    >
                                        <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                )}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const KnowledgeDocumentFormModalBody: React.FC<KnowledgeDocumentFormModalProps> = ({
    replaceTarget,
    isSubmitting,
    errorMessage,
    onClose,
    onUpload,
    onReplace,
}) => {
    const [title, setTitle] = useState('');
    const [audience, setAudience] = useState<KnowledgeAudience>('member');
    const [requiredAccessGroup, setRequiredAccessGroup] = useState<string>(
        KNOWLEDGE_ACCESS_GROUPS_BY_AUDIENCE.member[0],
    );
    const [effectiveFrom, setEffectiveFrom] = useState('');
    const [effectiveUntil, setEffectiveUntil] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const [isDragActive, setIsDragActive] = useState(false);
    const [validationError, setValidationError] = useState<string | null>(null);

    const fromInputRef = useRef<HTMLInputElement | null>(null);
    const untilInputRef = useRef<HTMLInputElement | null>(null);

    const accessGroups = KNOWLEDGE_ACCESS_GROUPS_BY_AUDIENCE[audience];

    const handleAudienceChange = (nextValue: string) => {
        const nextAudience = nextValue as KnowledgeAudience;
        setAudience(nextAudience);
        setRequiredAccessGroup(KNOWLEDGE_ACCESS_GROUPS_BY_AUDIENCE[nextAudience][0]);
    };

    const openDatePicker = (inputEl: HTMLInputElement | null) => {
        if (!inputEl) return;
        inputEl.focus();
        const pickerInput = inputEl as HTMLInputElement & { showPicker?: () => void };
        if (typeof pickerInput.showPicker === 'function') {
            try {
                pickerInput.showPicker();
            } catch {
                // Fallback to native focus if browser blocks programmatic showPicker
            }
        }
    };

    const handleFilePicked = (picked: File | null) => {
        setValidationError(null);
        setFile(picked);
    };

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        setValidationError(null);

        if (!file) {
            setValidationError('Please choose a .txt, .md, .pdf, or .docx file.');
            return;
        }
        if (file.size > KNOWLEDGE_DOCUMENT_MAX_BYTES) {
            setValidationError('File exceeds the 10 MB maximum size limit.');
            return;
        }

        if (replaceTarget) {
            await onReplace({ documentId: replaceTarget.documentId, file });
            return;
        }

        const trimmedTitle = title.trim();
        if (!trimmedTitle) {
            setValidationError('Document title is required.');
            return;
        }
        if (effectiveFrom && effectiveUntil && effectiveUntil < effectiveFrom) {
            setValidationError('Effective Until date must be on or after Effective From.');
            return;
        }

        await onUpload({
            file,
            title: trimmedTitle,
            audience,
            requiredAccessGroup,
            effectiveFrom: effectiveFrom ? new Date(`${effectiveFrom}T00:00:00.000Z`).toISOString() : undefined,
            effectiveUntil: effectiveUntil ? new Date(`${effectiveUntil}T23:59:59.999Z`).toISOString() : undefined,
        });
    };

    const displayError = validationError ?? errorMessage;

    return (
        <form className={styles.form} onSubmit={(e) => void handleSubmit(e)}>
            {displayError && (
                <div className={styles.errorBanner} role="alert">
                    {displayError}
                </div>
            )}

            {!replaceTarget && (
                <>
                    <div className={styles.fieldGroup}>
                        <label className={styles.label} htmlFor="kb-doc-title">
                            Title <span className={styles.required}>*</span>
                        </label>
                        <input
                            id="kb-doc-title"
                            className={styles.input}
                            type="text"
                            placeholder="e.g. Member Onboarding & Safety Guide"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            maxLength={160}
                            disabled={isSubmitting}
                            required
                        />
                    </div>

                    <div className={styles.fieldRow}>
                        <div className={styles.fieldGroup}>
                            <label className={styles.label} htmlFor="kb-doc-audience">
                                Audience <span className={styles.required}>*</span>
                            </label>
                            <ThemedSelect
                                id="kb-doc-audience"
                                label="Audience"
                                value={audience}
                                options={KNOWLEDGE_AUDIENCE_OPTIONS}
                                disabled={isSubmitting}
                                onChange={handleAudienceChange}
                            />
                        </div>

                        <div className={styles.fieldGroup}>
                            <label className={styles.label} htmlFor="kb-doc-access-group">
                                Required Access Group <span className={styles.required}>*</span>
                            </label>
                            <ThemedSelect
                                id="kb-doc-access-group"
                                label="Required Access Group"
                                value={requiredAccessGroup}
                                options={accessGroups.map((group) => ({ value: group, label: group }))}
                                disabled={isSubmitting}
                                onChange={setRequiredAccessGroup}
                            />
                        </div>
                    </div>

                    <div className={styles.fieldRow}>
                        <div className={styles.fieldGroup}>
                            <div className={styles.labelRow}>
                                <label className={styles.label} htmlFor="kb-doc-effective-from">
                                    Effective From (Optional)
                                </label>
                                {effectiveFrom && (
                                    <button
                                        type="button"
                                        className={styles.clearLink}
                                        onClick={() => setEffectiveFrom('')}
                                    >
                                        Clear
                                    </button>
                                )}
                            </div>
                            <div className={styles.dateBox} onClick={() => openDatePicker(fromInputRef.current)}>
                                <input
                                    ref={fromInputRef}
                                    id="kb-doc-effective-from"
                                    className={styles.dateInput}
                                    type="date"
                                    value={effectiveFrom}
                                    disabled={isSubmitting}
                                    onChange={(e) => setEffectiveFrom(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className={styles.fieldGroup}>
                            <div className={styles.labelRow}>
                                <label className={styles.label} htmlFor="kb-doc-effective-until">
                                    Effective Until (Optional)
                                </label>
                                {effectiveUntil && (
                                    <button
                                        type="button"
                                        className={styles.clearLink}
                                        onClick={() => setEffectiveUntil('')}
                                    >
                                        Clear
                                    </button>
                                )}
                            </div>
                            <div className={styles.dateBox} onClick={() => openDatePicker(untilInputRef.current)}>
                                <input
                                    ref={untilInputRef}
                                    id="kb-doc-effective-until"
                                    className={styles.dateInput}
                                    type="date"
                                    min={effectiveFrom || undefined}
                                    value={effectiveUntil}
                                    disabled={isSubmitting}
                                    onChange={(e) => setEffectiveUntil(e.target.value)}
                                />
                            </div>
                        </div>
                    </div>
                </>
            )}

            <div className={styles.fieldGroup}>
                <label className={styles.label} htmlFor="kb-doc-file">
                    Document File <span className={styles.required}>*</span>
                </label>
                <label
                    htmlFor="kb-doc-file"
                    className={`${styles.dropzone} ${isDragActive ? styles.dropzoneActive : ''} ${
                        file ? styles.dropzoneSelected : ''
                    }`}
                    onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragActive(true);
                    }}
                    onDragLeave={() => setIsDragActive(false)}
                    onDrop={(e) => {
                        e.preventDefault();
                        setIsDragActive(false);
                        const dropped = e.dataTransfer.files?.[0] ?? null;
                        if (dropped) handleFilePicked(dropped);
                    }}
                >
                    <input
                        id="kb-doc-file"
                        className={styles.hiddenFileInput}
                        type="file"
                        accept={KNOWLEDGE_DOCUMENT_ACCEPT_EXTENSIONS}
                        disabled={isSubmitting}
                        onChange={(e) => handleFilePicked(e.target.files?.[0] ?? null)}
                    />
                    {file ? (
                        <div className={styles.fileSelectedRow}>
                            <div className={styles.fileInfo}>
                                <span className={styles.fileName}>{file.name}</span>
                                <span className={styles.fileSize}>{formatFileSize(file.size)}</span>
                            </div>
                            <span className={styles.browsePill}>Change File</span>
                        </div>
                    ) : (
                        <div className={styles.dropzoneEmpty}>
                            <span className={styles.browsePill}>Choose File</span>
                            <span className={styles.dropzoneHint}>
                                or drag and drop (.TXT, .MD, .PDF, .DOCX — max 10 MB)
                            </span>
                        </div>
                    )}
                </label>
            </div>

            <div className={styles.actions}>
                <button type="button" className={styles.secondaryBtn} disabled={isSubmitting} onClick={onClose}>
                    Cancel
                </button>
                <button type="submit" className={styles.primaryBtn} disabled={isSubmitting}>
                    {isSubmitting ? 'Submitting...' : replaceTarget ? 'Replace File' : 'Upload & Index'}
                </button>
            </div>
        </form>
    );
};

export const KnowledgeDocumentFormModal: React.FC<KnowledgeDocumentFormModalProps> = (props) => {
    const { isOpen, replaceTarget, onClose } = props;

    return (
        <AdminModal
            isOpen={isOpen}
            onClose={onClose}
            title={replaceTarget ? `Replace: ${replaceTarget.title}` : 'Upload Knowledge Document'}
            subtitle={
                replaceTarget
                    ? 'Upload a new source revision to re-index this document.'
                    : 'Index a new guide for member or admin RAG retrieval.'
            }
            size="md"
        >
            <KnowledgeDocumentFormModalBody key={replaceTarget?.documentId ?? 'new'} {...props} />
        </AdminModal>
    );
};

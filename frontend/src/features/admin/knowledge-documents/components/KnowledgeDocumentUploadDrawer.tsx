import React, { useEffect, useState } from 'react';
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
import styles from './KnowledgeDocumentUploadDrawer.module.css';

interface KnowledgeDocumentUploadDrawerProps {
    readonly isOpen: boolean;
    readonly replaceTarget: KnowledgeDocumentItemDto | null;
    readonly isSubmitting: boolean;
    readonly errorMessage: string | null;
    readonly onClose: () => void;
    readonly onUpload: (payload: UploadKnowledgeDocumentPayload) => Promise<void>;
    readonly onReplace: (payload: ReplaceKnowledgeDocumentPayload) => Promise<void>;
}

export const KnowledgeDocumentUploadDrawer: React.FC<KnowledgeDocumentUploadDrawerProps> = ({
    isOpen,
    replaceTarget,
    isSubmitting,
    errorMessage,
    onClose,
    onUpload,
    onReplace,
}) => {
    const [title, setTitle] = useState('');
    const [audience, setAudience] = useState<KnowledgeAudience>('member');
    const [requiredAccessGroup, setRequiredAccessGroup] = useState('member-general');
    const [effectiveFrom, setEffectiveFrom] = useState('');
    const [effectiveUntil, setEffectiveUntil] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const [validationError, setValidationError] = useState<string | null>(null);

    useEffect(() => {
        if (!isOpen) return;
        setFile(null);
        setValidationError(null);
        if (!replaceTarget) {
            setTitle('');
            setAudience('member');
            setRequiredAccessGroup(KNOWLEDGE_ACCESS_GROUPS_BY_AUDIENCE.member[0]);
            setEffectiveFrom('');
            setEffectiveUntil('');
        }
    }, [isOpen, replaceTarget]);

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const accessGroups = KNOWLEDGE_ACCESS_GROUPS_BY_AUDIENCE[audience];

    const handleAudienceChange = (nextAudience: KnowledgeAudience) => {
        setAudience(nextAudience);
        setRequiredAccessGroup(KNOWLEDGE_ACCESS_GROUPS_BY_AUDIENCE[nextAudience][0]);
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

        await onUpload({
            file,
            title: trimmedTitle,
            audience,
            requiredAccessGroup,
            effectiveFrom: effectiveFrom ? new Date(effectiveFrom).toISOString() : undefined,
            effectiveUntil: effectiveUntil ? new Date(effectiveUntil).toISOString() : undefined,
        });
    };

    const displayError = validationError ?? errorMessage;

    return (
        <div className={styles.backdrop} role="dialog" aria-modal="true" aria-label="Knowledge document upload">
            <div className={styles.drawer}>
                <div className={styles.header}>
                    <h2 className={styles.title}>
                        {replaceTarget ? `Replace: ${replaceTarget.title}` : 'Upload Knowledge Document'}
                    </h2>
                    <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close drawer">
                        Close
                    </button>
                </div>

                <form className={styles.form} onSubmit={handleSubmit}>
                    {!replaceTarget && (
                        <>
                            <div className={styles.field}>
                                <label className={styles.label} htmlFor="kb-doc-title">
                                    Title
                                </label>
                                <input
                                    id="kb-doc-title"
                                    className={styles.input}
                                    type="text"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    maxLength={160}
                                    required
                                />
                            </div>

                            <div className={styles.field}>
                                <label className={styles.label} htmlFor="kb-doc-audience">
                                    Audience
                                </label>
                                <select
                                    id="kb-doc-audience"
                                    className={styles.select}
                                    value={audience}
                                    onChange={(e) => handleAudienceChange(e.target.value as KnowledgeAudience)}
                                >
                                    {KNOWLEDGE_AUDIENCE_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className={styles.field}>
                                <label className={styles.label} htmlFor="kb-doc-access-group">
                                    Required Access Group
                                </label>
                                <select
                                    id="kb-doc-access-group"
                                    className={styles.select}
                                    value={requiredAccessGroup}
                                    onChange={(e) => setRequiredAccessGroup(e.target.value)}
                                >
                                    {accessGroups.map((group) => (
                                        <option key={group} value={group}>
                                            {group}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className={styles.field}>
                                <label className={styles.label} htmlFor="kb-doc-effective-from">
                                    Effective From (Optional)
                                </label>
                                <input
                                    id="kb-doc-effective-from"
                                    className={styles.input}
                                    type="datetime-local"
                                    value={effectiveFrom}
                                    onChange={(e) => setEffectiveFrom(e.target.value)}
                                />
                            </div>

                            <div className={styles.field}>
                                <label className={styles.label} htmlFor="kb-doc-effective-until">
                                    Effective Until (Optional)
                                </label>
                                <input
                                    id="kb-doc-effective-until"
                                    className={styles.input}
                                    type="datetime-local"
                                    value={effectiveUntil}
                                    onChange={(e) => setEffectiveUntil(e.target.value)}
                                />
                            </div>
                        </>
                    )}

                    <div className={styles.field}>
                        <label className={styles.label} htmlFor="kb-doc-file">
                            Document File (.txt, .md, .pdf, .docx — max 10 MB)
                        </label>
                        <input
                            id="kb-doc-file"
                            className={styles.input}
                            type="file"
                            accept={KNOWLEDGE_DOCUMENT_ACCEPT_EXTENSIONS}
                            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                            required
                        />
                    </div>

                    {displayError && <p className={styles.errorText}>{displayError}</p>}

                    <div className={styles.actions}>
                        <button type="button" className={styles.closeBtn} onClick={onClose}>
                            Cancel
                        </button>
                        <button type="submit" className={styles.primaryBtn} disabled={isSubmitting}>
                            {isSubmitting ? 'Submitting...' : replaceTarget ? 'Replace File' : 'Upload & Index'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

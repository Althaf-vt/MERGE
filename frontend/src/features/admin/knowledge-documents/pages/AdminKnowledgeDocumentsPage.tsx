import React, { useEffect, useMemo, useState } from 'react';
import { useAppSelector } from '../../../../app/hooks';
import { AdminPageTransition } from '../../../../shared/admin/components/admin-page-transition.component';
import { ADMIN_PERMISSIONS, ADMIN_ROLES } from '../../../../shared/admin/constants/admin-rbac.constants';
import {
    useDeleteKnowledgeDocumentMutation,
    useGetKnowledgeDocumentsQuery,
    useReEmbedKnowledgeDocumentMutation,
    useReplaceKnowledgeDocumentFileMutation,
    useUploadKnowledgeDocumentMutation,
} from '../api/knowledge-documents.api';
import { KnowledgeDocumentTable } from '../components/KnowledgeDocumentTable';
import { KnowledgeDocumentUploadDrawer } from '../components/KnowledgeDocumentUploadDrawer';
import { KNOWLEDGE_DOCUMENT_POLL_INTERVAL_MS } from '../constants/knowledge-documents.constants';
import type {
    KnowledgeDocumentItemDto,
    ReplaceKnowledgeDocumentPayload,
    UploadKnowledgeDocumentPayload,
} from '../types/knowledge-documents.types';
import styles from './AdminKnowledgeDocumentsPage.module.css';

export const AdminKnowledgeDocumentsPage: React.FC = () => {
    const { admin } = useAppSelector((state) => state.adminAuth);
    const canManage =
        admin?.role === ADMIN_ROLES.SUPER_ADMIN ||
        Boolean(admin?.permissions?.includes(ADMIN_PERMISSIONS.KNOWLEDGE_MANAGE));

    const [drawerOpen, setDrawerOpen] = useState(false);
    const [replaceTarget, setReplaceTarget] = useState<KnowledgeDocumentItemDto | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<KnowledgeDocumentItemDto | null>(null);
    const [confirmTitle, setConfirmTitle] = useState('');
    const [actionError, setActionError] = useState<string | null>(null);

    const initialQuery = useGetKnowledgeDocumentsQuery(undefined, { skip: !canManage });
    const hasPendingOperations = useMemo(
        () =>
            (initialQuery.data?.data ?? []).some(
                (doc) => doc.status === 'processing' || doc.status === 'removing',
            ),
        [initialQuery.data],
    );

    const { data, isLoading, isError } = useGetKnowledgeDocumentsQuery(undefined, {
        skip: !canManage,
        pollingInterval: hasPendingOperations ? KNOWLEDGE_DOCUMENT_POLL_INTERVAL_MS : 0,
    });

    const [uploadDocument, { isLoading: isUploading }] = useUploadKnowledgeDocumentMutation();
    const [replaceDocument, { isLoading: isReplacing }] = useReplaceKnowledgeDocumentFileMutation();
    const [reEmbedDocument, { isLoading: isReEmbedding }] = useReEmbedKnowledgeDocumentMutation();
    const [deleteDocument, { isLoading: isDeleting }] = useDeleteKnowledgeDocumentMutation();

    useEffect(() => {
        if (!deleteTarget) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setDeleteTarget(null);
                setConfirmTitle('');
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [deleteTarget]);

    const documents = data?.data ?? [];
    const isMutating = isUploading || isReplacing || isReEmbedding || isDeleting;

    if (!canManage) {
        return (
            <AdminPageTransition>
                <div className={styles.container}>
                    <div className={styles.errorBanner}>You do not have permission to manage knowledge documents.</div>
                </div>
            </AdminPageTransition>
        );
    }

    const handleUpload = async (payload: UploadKnowledgeDocumentPayload) => {
        setActionError(null);
        try {
            await uploadDocument(payload).unwrap();
            setDrawerOpen(false);
        } catch {
            setActionError('Failed to upload knowledge document. Please verify the file and metadata.');
        }
    };

    const handleReplace = async (payload: ReplaceKnowledgeDocumentPayload) => {
        setActionError(null);
        try {
            await replaceDocument(payload).unwrap();
            setDrawerOpen(false);
            setReplaceTarget(null);
        } catch {
            setActionError('Failed to replace knowledge document file.');
        }
    };

    const handleReEmbed = async (doc: KnowledgeDocumentItemDto) => {
        setActionError(null);
        try {
            await reEmbedDocument({ documentId: doc.documentId }).unwrap();
        } catch {
            setActionError('Failed to queue knowledge document re-embedding.');
        }
    };

    const handleConfirmDelete = async () => {
        if (!deleteTarget) return;
        setActionError(null);
        try {
            await deleteDocument({ documentId: deleteTarget.documentId, confirmTitle }).unwrap();
            setDeleteTarget(null);
            setConfirmTitle('');
        } catch {
            setActionError('Failed to delete knowledge document. Ensure the confirmation title matches.');
        }
    };

    return (
        <AdminPageTransition>
            <div className={styles.container}>
                <div className={styles.header}>
                    <div>
                        <h1 className={styles.title}>Knowledge Documents</h1>
                        <div className={styles.subtitle}>
                            Manage member and admin RAG knowledge guides, builds, and re-embeddings
                        </div>
                    </div>
                    <button
                        type="button"
                        className={styles.primaryBtn}
                        onClick={() => {
                            setActionError(null);
                            setReplaceTarget(null);
                            setDrawerOpen(true);
                        }}
                    >
                        Upload Document
                    </button>
                </div>

                {hasPendingOperations && (
                    <div className={styles.statusBanner}>
                        Indexing or cleanup is in progress. Status refreshes automatically.
                    </div>
                )}

                {(isError || actionError) && (
                    <div className={styles.errorBanner}>
                        {actionError ?? 'Unable to load knowledge documents.'}
                    </div>
                )}

                {isLoading ? (
                    <div className={styles.statusBanner}>Loading knowledge documents...</div>
                ) : (
                    <KnowledgeDocumentTable
                        documents={documents}
                        isBusy={isMutating}
                        onReplace={(doc) => {
                            setActionError(null);
                            setReplaceTarget(doc);
                            setDrawerOpen(true);
                        }}
                        onReEmbed={handleReEmbed}
                        onRequestDelete={(doc) => {
                            setActionError(null);
                            setDeleteTarget(doc);
                            setConfirmTitle('');
                        }}
                    />
                )}

                <KnowledgeDocumentUploadDrawer
                    isOpen={drawerOpen}
                    replaceTarget={replaceTarget}
                    isSubmitting={isUploading || isReplacing}
                    errorMessage={actionError}
                    onClose={() => {
                        setDrawerOpen(false);
                        setReplaceTarget(null);
                    }}
                    onUpload={handleUpload}
                    onReplace={handleReplace}
                />

                {deleteTarget && (
                    <div className={styles.modalBackdrop} role="dialog" aria-modal="true" aria-label="Confirm delete">
                        <div className={styles.modal}>
                            <h2 className={styles.modalTitle}>Delete Knowledge Document</h2>
                            <p>
                                Type <strong>{deleteTarget.title}</strong> to withdraw and queue cleanup.
                            </p>
                            <input
                                className={styles.modalInput}
                                type="text"
                                value={confirmTitle}
                                onChange={(e) => setConfirmTitle(e.target.value)}
                                placeholder={deleteTarget.title}
                                aria-label="Confirm document title"
                            />
                            <div className={styles.modalActions}>
                                <button
                                    type="button"
                                    className={styles.secondaryBtn}
                                    onClick={() => {
                                        setDeleteTarget(null);
                                        setConfirmTitle('');
                                    }}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    className={styles.dangerConfirmBtn}
                                    disabled={isDeleting || confirmTitle.trim() !== deleteTarget.title}
                                    onClick={handleConfirmDelete}
                                >
                                    {isDeleting ? 'Deleting...' : 'Confirm Delete'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </AdminPageTransition>
    );
};

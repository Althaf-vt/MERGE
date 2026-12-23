import React, { useMemo, useState } from 'react';
import { useAppSelector } from '../../../../app/hooks';
import { AdminModal } from '../../../../shared/admin/components/admin-modal.component';
import { AdminPageTransition } from '../../../../shared/admin/components/admin-page-transition.component';
import { ADMIN_PERMISSIONS, ADMIN_ROLES } from '../../../../shared/admin/constants/admin-rbac.constants';
import adminListStyles from '../../../../shared/admin/styles/admin-list-page.module.css';
import {
    useDeleteKnowledgeDocumentMutation,
    useGetKnowledgeDocumentsQuery,
    useReEmbedKnowledgeDocumentMutation,
    useReplaceKnowledgeDocumentFileMutation,
    useUploadKnowledgeDocumentMutation,
} from '../api/knowledge-documents.api';
import { KnowledgeDocumentFormModal } from '../components/KnowledgeDocumentFormModal';
import { KnowledgeDocumentTable } from '../components/KnowledgeDocumentTable';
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

    const [modalOpen, setModalOpen] = useState(false);
    const [replaceTarget, setReplaceTarget] = useState<KnowledgeDocumentItemDto | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<KnowledgeDocumentItemDto | null>(null);
    const [confirmTitle, setConfirmTitle] = useState('');
    const [actionError, setActionError] = useState<string | null>(null);

    const initialQuery = useGetKnowledgeDocumentsQuery(undefined, { skip: !canManage });
    const hasPendingOperations = useMemo(
        () => (initialQuery.data?.data ?? []).some((doc) => doc.status === 'processing' || doc.status === 'removing'),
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

    const documents = data?.data ?? [];
    const isMutating = isUploading || isReplacing || isReEmbedding || isDeleting;

    if (!canManage) {
        return (
            <AdminPageTransition>
                <div className={adminListStyles.container}>
                    <div className={styles.errorBanner}>You do not have permission to manage knowledge documents.</div>
                </div>
            </AdminPageTransition>
        );
    }

    const handleUpload = async (payload: UploadKnowledgeDocumentPayload) => {
        setActionError(null);
        try {
            await uploadDocument(payload).unwrap();
            setModalOpen(false);
        } catch {
            setActionError('Failed to upload knowledge document. Please verify the file and metadata.');
        }
    };

    const handleReplace = async (payload: ReplaceKnowledgeDocumentPayload) => {
        setActionError(null);
        try {
            await replaceDocument(payload).unwrap();
            setModalOpen(false);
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
            <div className={`${adminListStyles.container} ${styles.page}`}>
                <header className={adminListStyles.header}>
                    <div>
                        <h1 className={adminListStyles.title}>Knowledge Documents</h1>
                        <p className={adminListStyles.subtitle}>
                            Manage member and admin RAG knowledge guides, builds, and re-embeddings
                        </p>
                    </div>
                    <button
                        type="button"
                        className={styles.primaryBtn}
                        onClick={() => {
                            setActionError(null);
                            setReplaceTarget(null);
                            setModalOpen(true);
                        }}
                    >
                        + Upload Document
                    </button>
                </header>

                {hasPendingOperations && (
                    <div className={styles.statusBanner} role="status">
                        Indexing or cleanup is in progress. Status refreshes automatically.
                    </div>
                )}

                {(isError || actionError) && (
                    <div className={styles.errorBanner} role="alert">
                        {actionError ?? 'Unable to load knowledge documents.'}
                    </div>
                )}

                <KnowledgeDocumentTable
                    documents={documents}
                    isLoading={isLoading}
                    isBusy={isMutating}
                    onReplace={(doc) => {
                        setActionError(null);
                        setReplaceTarget(doc);
                        setModalOpen(true);
                    }}
                    onReEmbed={(doc) => void handleReEmbed(doc)}
                    onRequestDelete={(doc) => {
                        setActionError(null);
                        setDeleteTarget(doc);
                        setConfirmTitle('');
                    }}
                />

                <KnowledgeDocumentFormModal
                    isOpen={modalOpen}
                    replaceTarget={replaceTarget}
                    isSubmitting={isUploading || isReplacing}
                    errorMessage={actionError}
                    onClose={() => {
                        setModalOpen(false);
                        setReplaceTarget(null);
                    }}
                    onUpload={handleUpload}
                    onReplace={handleReplace}
                />

                <AdminModal
                    isOpen={Boolean(deleteTarget)}
                    onClose={() => {
                        setDeleteTarget(null);
                        setConfirmTitle('');
                    }}
                    title="Delete Knowledge Document"
                    subtitle="This action withdraws the document and queues vector cleanup."
                    size="sm"
                >
                    {deleteTarget && (
                        <div className={styles.deleteBody}>
                            <p className={styles.deletePrompt}>
                                Type <strong>{deleteTarget.title}</strong> to confirm deletion.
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
                                    className={adminListStyles.actionButton}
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
                                    onClick={() => void handleConfirmDelete()}
                                >
                                    {isDeleting ? 'Deleting...' : 'Confirm Delete'}
                                </button>
                            </div>
                        </div>
                    )}
                </AdminModal>
            </div>
        </AdminPageTransition>
    );
};

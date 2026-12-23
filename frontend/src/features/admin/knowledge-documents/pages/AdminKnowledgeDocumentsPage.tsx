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
    const [pendingReplace, setPendingReplace] = useState<{
        readonly doc: KnowledgeDocumentItemDto;
        readonly payload: ReplaceKnowledgeDocumentPayload;
    } | null>(null);
    const [reEmbedTarget, setReEmbedTarget] = useState<KnowledgeDocumentItemDto | null>(null);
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

    const handleReplaceRequest = (payload: ReplaceKnowledgeDocumentPayload): Promise<void> => {
        if (!replaceTarget) return Promise.resolve();
        setActionError(null);
        setPendingReplace({ doc: replaceTarget, payload });
        setModalOpen(false);
        setReplaceTarget(null);
        return Promise.resolve();
    };

    const handleConfirmReplace = async () => {
        if (!pendingReplace) return;
        setActionError(null);
        try {
            await replaceDocument(pendingReplace.payload).unwrap();
            setPendingReplace(null);
        } catch {
            setActionError('Failed to replace knowledge document file.');
        }
    };

    const handleConfirmReEmbed = async () => {
        if (!reEmbedTarget) return;
        setActionError(null);
        try {
            await reEmbedDocument({ documentId: reEmbedTarget.documentId }).unwrap();
            setReEmbedTarget(null);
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
                    onReEmbed={(doc) => {
                        setActionError(null);
                        setReEmbedTarget(doc);
                    }}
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
                    onReplace={handleReplaceRequest}
                />

                <AdminModal
                    isOpen={Boolean(pendingReplace)}
                    onClose={() => setPendingReplace(null)}
                    title="Confirm Document Replacement"
                    subtitle="Replacing the source file creates a new revision and re-indexes vectors."
                    size="sm"
                >
                    {pendingReplace && (
                        <div className={styles.deleteBody}>
                            <p className={styles.deletePrompt}>
                                Replace <strong>{pendingReplace.doc.title}</strong> (v
                                {pendingReplace.doc.contentRevision} &rarr; v{pendingReplace.doc.contentRevision + 1})
                                with <strong>{pendingReplace.payload.file.name}</strong>?
                            </p>
                            <div className={styles.modalActions}>
                                <button
                                    type="button"
                                    className={adminListStyles.actionButton}
                                    disabled={isReplacing}
                                    onClick={() => setPendingReplace(null)}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    className={styles.primaryBtn}
                                    disabled={isReplacing}
                                    onClick={() => void handleConfirmReplace()}
                                >
                                    {isReplacing ? 'Replacing...' : 'Confirm Replace'}
                                </button>
                            </div>
                        </div>
                    )}
                </AdminModal>

                <AdminModal
                    isOpen={Boolean(reEmbedTarget)}
                    onClose={() => setReEmbedTarget(null)}
                    title="Confirm Re-embed"
                    subtitle="Re-embed the active document revision into the vector store."
                    size="sm"
                >
                    {reEmbedTarget && (
                        <div className={styles.deleteBody}>
                            <p className={styles.deletePrompt}>
                                Queue re-embedding for <strong>{reEmbedTarget.title}</strong> (v
                                {reEmbedTarget.contentRevision}) using the active embedding profile?
                            </p>
                            <div className={styles.modalActions}>
                                <button
                                    type="button"
                                    className={adminListStyles.actionButton}
                                    disabled={isReEmbedding}
                                    onClick={() => setReEmbedTarget(null)}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    className={styles.primaryBtn}
                                    disabled={isReEmbedding}
                                    onClick={() => void handleConfirmReEmbed()}
                                >
                                    {isReEmbedding ? 'Queuing...' : 'Confirm Re-embed'}
                                </button>
                            </div>
                        </div>
                    )}
                </AdminModal>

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

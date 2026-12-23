import React from 'react';
import { AdminTable } from '../../../../shared/admin/components/admin-table.component';
import type { AdminTableColumn } from '../../../../shared/admin/types/admin-ui.types';
import { KNOWLEDGE_DOCUMENT_STATUS_LABELS } from '../constants/knowledge-documents.constants';
import type { KnowledgeDocumentItemDto } from '../types/knowledge-documents.types';
import styles from './KnowledgeDocumentTable.module.css';

interface KnowledgeDocumentTableProps {
    readonly documents: readonly KnowledgeDocumentItemDto[];
    readonly isLoading?: boolean;
    readonly isBusy: boolean;
    readonly onReplace: (doc: KnowledgeDocumentItemDto) => void;
    readonly onReEmbed: (doc: KnowledgeDocumentItemDto) => void;
    readonly onRequestDelete: (doc: KnowledgeDocumentItemDto) => void;
}

export const KnowledgeDocumentTable: React.FC<KnowledgeDocumentTableProps> = ({
    documents,
    isLoading = false,
    isBusy,
    onReplace,
    onReEmbed,
    onRequestDelete,
}) => {
    const columns: readonly AdminTableColumn<KnowledgeDocumentItemDto>[] = [
        {
            id: 'title',
            header: 'Title',
            render: (doc) => <span className={styles.titleCell}>{doc.title}</span>,
        },
        {
            id: 'audience',
            header: 'Audience',
            render: (doc) => <span className={styles.audienceBadge}>{doc.audience}</span>,
        },
        {
            id: 'accessGroup',
            header: 'Access Group',
            render: (doc) => <span className={styles.codePill}>{doc.requiredAccessGroup}</span>,
        },
        {
            id: 'revision',
            header: 'Revision',
            render: (doc) => <span className={styles.mutedText}>v{doc.contentRevision}</span>,
        },
        {
            id: 'status',
            header: 'Status',
            render: (doc) => (
                <span className={`${styles.badge} ${styles[doc.status]}`}>
                    {KNOWLEDGE_DOCUMENT_STATUS_LABELS[doc.status]}
                </span>
            ),
        },
        {
            id: 'updated',
            header: 'Updated',
            render: (doc) => <span className={styles.mutedText}>{new Date(doc.updatedAt).toLocaleString()}</span>,
        },
        {
            id: 'actions',
            header: 'Actions',
            render: (doc) => {
                const locked =
                    isBusy || doc.status === 'processing' || doc.status === 'removing' || doc.status === 'withdrawn';
                return (
                    <div className={styles.actions}>
                        <button
                            type="button"
                            className={styles.actionBtn}
                            disabled={locked}
                            onClick={() => onReplace(doc)}
                        >
                            Replace
                        </button>
                        <button
                            type="button"
                            className={styles.actionBtn}
                            disabled={locked}
                            onClick={() => onReEmbed(doc)}
                        >
                            Re-embed
                        </button>
                        <button
                            type="button"
                            className={`${styles.actionBtn} ${styles.dangerBtn}`}
                            disabled={locked}
                            onClick={() => onRequestDelete(doc)}
                        >
                            Delete
                        </button>
                    </div>
                );
            },
        },
    ];

    return (
        <AdminTable
            columns={[...columns]}
            data={[...documents]}
            keyExtractor={(doc) => doc.documentId}
            ariaLabel="Knowledge documents"
            isLoading={isLoading}
            loadingMessage="LOADING KNOWLEDGE DOCUMENTS..."
            emptyMessage="NO KNOWLEDGE DOCUMENTS UPLOADED YET."
        />
    );
};

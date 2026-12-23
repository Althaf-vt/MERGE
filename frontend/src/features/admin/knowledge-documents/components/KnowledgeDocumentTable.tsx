import React from 'react';
import { KNOWLEDGE_DOCUMENT_STATUS_LABELS } from '../constants/knowledge-documents.constants';
import type { KnowledgeDocumentItemDto } from '../types/knowledge-documents.types';
import styles from './KnowledgeDocumentTable.module.css';

interface KnowledgeDocumentTableProps {
    readonly documents: readonly KnowledgeDocumentItemDto[];
    readonly isBusy: boolean;
    readonly onReplace: (doc: KnowledgeDocumentItemDto) => void;
    readonly onReEmbed: (doc: KnowledgeDocumentItemDto) => void;
    readonly onRequestDelete: (doc: KnowledgeDocumentItemDto) => void;
}

export const KnowledgeDocumentTable: React.FC<KnowledgeDocumentTableProps> = ({
    documents,
    isBusy,
    onReplace,
    onReEmbed,
    onRequestDelete,
}) => {
    if (documents.length === 0) {
        return (
            <div className={styles.tableWrapper}>
                <div className={styles.emptyState}>No knowledge documents uploaded yet.</div>
            </div>
        );
    }

    return (
        <div className={styles.tableWrapper}>
            <table className={styles.table}>
                <thead>
                    <tr>
                        <th>Title</th>
                        <th>Audience</th>
                        <th>Access Group</th>
                        <th>Revision</th>
                        <th>Status</th>
                        <th>Updated</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {documents.map((doc) => {
                        const locked =
                            isBusy ||
                            doc.status === 'processing' ||
                            doc.status === 'removing' ||
                            doc.status === 'withdrawn';
                        return (
                            <tr key={doc.documentId}>
                                <td>{doc.title}</td>
                                <td>{doc.audience}</td>
                                <td>{doc.requiredAccessGroup}</td>
                                <td>v{doc.contentRevision}</td>
                                <td>
                                    <span className={`${styles.badge} ${styles[doc.status]}`}>
                                        {KNOWLEDGE_DOCUMENT_STATUS_LABELS[doc.status]}
                                    </span>
                                </td>
                                <td>{new Date(doc.updatedAt).toLocaleString()}</td>
                                <td>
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
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};

import type { KnowledgeAudience, KnowledgeDocumentStatus } from '../types/knowledge-documents.types';

export const KNOWLEDGE_DOCUMENT_POLL_INTERVAL_MS = 4000;

export const KNOWLEDGE_DOCUMENT_MAX_BYTES = 10 * 1024 * 1024;

export const KNOWLEDGE_DOCUMENT_ACCEPT_EXTENSIONS = '.txt,.md,.pdf,.docx';

export const KNOWLEDGE_DOCUMENT_ALLOWED_MIME_TYPES: readonly string[] = [
    'text/plain',
    'text/markdown',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

export const KNOWLEDGE_AUDIENCE_OPTIONS: readonly { readonly value: KnowledgeAudience; readonly label: string }[] = [
    { value: 'member', label: 'Member' },
    { value: 'admin', label: 'Admin' },
];

export const KNOWLEDGE_ACCESS_GROUPS_BY_AUDIENCE: Readonly<Record<KnowledgeAudience, readonly string[]>> = {
    member: ['member-general'],
    admin: [
        'admin-general',
        'reports-view',
        'report-operators',
        'support-view',
        'support-operators',
        'users-view',
        'settings-view',
        'billing-view',
    ],
};

export const KNOWLEDGE_DOCUMENT_STATUS_LABELS: Readonly<Record<KnowledgeDocumentStatus, string>> = {
    ready: 'Ready',
    processing: 'Processing',
    removing: 'Removing',
    failed: 'Failed',
    withdrawn: 'Withdrawn',
};

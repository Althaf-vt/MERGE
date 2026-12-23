import React, { useEffect } from 'react';
import { useAppSelector } from '../../../../app/hooks';
import { KnowledgeChatWidget } from '../../../../shared/components/knowledge-chat/KnowledgeChatWidget';
import { useAskAdminKnowledgeQuestionMutation } from '../api/knowledge-documents.api';
import styles from './AdminKnowledgeChatDrawer.module.css';

interface AdminKnowledgeChatDrawerProps {
    readonly isOpen: boolean;
    readonly onClose: () => void;
}

export const AdminKnowledgeChatDrawer: React.FC<AdminKnowledgeChatDrawerProps> = ({ isOpen, onClose }) => {
    const admin = useAppSelector((state) => state.adminAuth.admin);
    const [askAdminQuestion] = useAskAdminKnowledgeQuestionMutation();

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const permissionKey = admin?.permissions?.join(',') ?? '';
    const authSessionKey = admin?.id ? `${admin.id}:${admin.role}:${permissionKey}` : null;

    return (
        <div
            className={styles.backdrop}
            role="dialog"
            aria-modal="true"
            aria-label="Admin knowledge assistant"
            onClick={onClose}
        >
            <div className={styles.drawer} onClick={(e) => e.stopPropagation()}>
                <div className={styles.topBar}>
                    <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close assistant">
                        Close
                    </button>
                </div>
                <KnowledgeChatWidget
                    title="Admin Knowledge Assistant"
                    subtitle="Answers scoped to your active admin role and permissions."
                    placeholder="Ask about moderation SOPs, reports, or internal guides..."
                    authSessionKey={authSessionKey}
                    variant="admin"
                    onAsk={(payload) => askAdminQuestion(payload)}
                />
            </div>
        </div>
    );
};

import React from 'react';
import { useAppSelector } from '../../../app/hooks';
import { KnowledgeChatWidget } from '../../../shared/components/knowledge-chat/KnowledgeChatWidget';
import { useAskKnowledgeQuestionMutation } from '../api/knowledge-chat.api';

export const KnowledgeChatPanel: React.FC = () => {
    const accessToken = useAppSelector((state) => state.auth.accessToken);
    const userId = useAppSelector((state) => state.auth.user?.id ?? null);
    const [askQuestion] = useAskKnowledgeQuestionMutation();

    const authSessionKey = accessToken && userId ? `${userId}:${accessToken.slice(-8)}` : null;

    return (
        <KnowledgeChatWidget
            title="MERGE Knowledge Assistant"
            subtitle="Get instant answers from published MERGE member guides before opening a support ticket."
            placeholder="Ask about billing, appeals, verification, or support..."
            authSessionKey={authSessionKey}
            variant="member"
            onAsk={(payload) => askQuestion(payload)}
        />
    );
};

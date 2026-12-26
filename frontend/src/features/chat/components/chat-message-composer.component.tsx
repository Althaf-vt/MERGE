import { type ChangeEvent, type FormEvent, type KeyboardEvent, useRef, useState } from 'react';
import { Spinner } from '../../../shared/components/ui/loader/spinner.component';
import { CHAT_POLICY } from '../constants/chat.constants';
import type { ChatConversationPreviewDto } from '../types/chat.types';
import { CloseIcon, ImagePlusIcon, SendIcon, ViewOnceIcon } from './chat-icons.component';
import styles from './chat-message-composer.module.css';

export interface ChatMessageComposerProps {
    conversation: ChatConversationPreviewDto;
    currentUserId: string;
    isSending: boolean;
    onSendText: (body: string) => Promise<boolean>;
    onSendImage: (file: File, isViewOnce: boolean, caption?: string) => Promise<boolean>;
}

const getDisabledReason = (conversation: ChatConversationPreviewDto, currentUserId: string): string | null => {
    if (conversation.isBlocked || !conversation.partner.isInteractable) {
        return 'Messaging is unavailable for this conversation.';
    }
    if (conversation.status === 'DECLINED') {
        return 'This message request was declined.';
    }
    if (conversation.status === 'REQUEST') {
        return conversation.requestInitiatorId === currentUserId
            ? 'Waiting for the recipient to accept your message request.'
            : 'Accept the message request above to reply.';
    }
    return null;
};

const isAllowedImageMime = (mimeType: string): boolean =>
    (CHAT_POLICY.ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(mimeType);

export const ChatMessageComposer = ({
    conversation,
    currentUserId,
    isSending,
    onSendText,
    onSendImage,
}: ChatMessageComposerProps) => {
    const [text, setText] = useState('');
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [isViewOnce, setIsViewOnce] = useState(false);
    const [validationError, setValidationError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const disabledReason = getDisabledReason(conversation, currentUserId);
    const isDisabled = Boolean(disabledReason) || isSending;
    const trimmedText = text.trim();
    const canSubmit = !isDisabled && (Boolean(selectedFile) || trimmedText.length > 0);

    const clearSelectedFile = () => {
        setSelectedFile(null);
        setIsViewOnce(false);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        setValidationError(null);
        const file = event.target.files?.[0];
        if (!file) return;

        if (!isAllowedImageMime(file.type)) {
            setValidationError('Only JPEG, PNG, and WebP images are allowed.');
            clearSelectedFile();
            return;
        }
        if (file.size > CHAT_POLICY.MAX_IMAGE_BYTES) {
            setValidationError('Image must be 5 MB or smaller.');
            clearSelectedFile();
            return;
        }
        setSelectedFile(file);
    };

    const submitMessage = async () => {
        if (!canSubmit) return;
        setValidationError(null);

        const ok = selectedFile
            ? await onSendImage(selectedFile, isViewOnce, trimmedText || undefined)
            : await onSendText(trimmedText);

        if (ok) {
            setText('');
            clearSelectedFile();
        }
    };

    const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        void submitMessage();
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            void submitMessage();
        }
    };

    if (disabledReason) {
        return (
            <div className={styles.disabledBanner} role="status">
                {disabledReason}
            </div>
        );
    }

    return (
        <form className={styles.composerForm} onSubmit={handleFormSubmit}>
            {validationError && (
                <div className={styles.errorBanner} role="alert">
                    {validationError}
                </div>
            )}

            {selectedFile && (
                <div className={styles.attachmentBar}>
                    <span className={styles.fileName}>{selectedFile.name}</span>
                    <button
                        type="button"
                        className={`${styles.viewOncePill} ${isViewOnce ? styles.viewOncePillActive : ''}`}
                        aria-pressed={isViewOnce}
                        onClick={() => setIsViewOnce((prev) => !prev)}
                        disabled={isSending}
                    >
                        <ViewOnceIcon size={14} />
                        <span>View once</span>
                    </button>
                    <button
                        type="button"
                        className={styles.removeFileButton}
                        onClick={clearSelectedFile}
                        disabled={isSending}
                        aria-label="Remove attachment"
                        title="Remove attachment"
                    >
                        <CloseIcon size={14} />
                    </button>
                </div>
            )}

            <div className={styles.pillBar}>
                <input
                    ref={fileInputRef}
                    type="file"
                    accept={CHAT_POLICY.ALLOWED_IMAGE_MIME_TYPES.join(',')}
                    className={styles.hiddenFileInput}
                    onChange={handleFileChange}
                    disabled={isDisabled}
                    aria-label="Attach image"
                />
                <button
                    type="button"
                    className={styles.attachButton}
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isDisabled}
                    aria-label="Attach photo"
                    title="Attach photo"
                >
                    <ImagePlusIcon size={19} />
                </button>

                <textarea
                    className={styles.textInput}
                    rows={1}
                    maxLength={CHAT_POLICY.MAX_MESSAGE_LENGTH}
                    placeholder={selectedFile ? 'Add a caption (optional)...' : 'Message...'}
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    onKeyDown={handleKeyDown}
                    disabled={isDisabled}
                    aria-label="Message input"
                />

                <button
                    type="submit"
                    className={styles.sendButton}
                    disabled={!canSubmit}
                    aria-label={isSending ? 'Sending message' : 'Send message'}
                    title="Send"
                >
                    {isSending ? <Spinner size="sm" tone="inverted" label="Sending message" /> : <SendIcon size={17} />}
                </button>
            </div>
        </form>
    );
};

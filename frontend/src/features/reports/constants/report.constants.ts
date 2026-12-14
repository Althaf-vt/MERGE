import type { ReportReason, ReportSource } from '../types/report.types';

export const REPORT_POLICY = {
    DESCRIPTION_MIN_LENGTH: 5,
    DESCRIPTION_MAX_LENGTH: 2000,
    MAX_EVIDENCE_PER_REPORT: 5,
    MAX_EVIDENCE_SIZE_BYTES: 5 * 1024 * 1024,
    ALLOWED_EVIDENCE_MIME_TYPES: ['image/jpeg', 'image/png', 'image/webp'] as const,
    EVIDENCE_UPLOAD_FIELD: 'evidence',
} as const;

export const REPORT_SOURCE_LABELS: Readonly<Record<ReportSource, string>> = {
    PROFILE: 'Profile',
    CHAT: 'Chat Conversation',
    AUDIO_CALL: 'Audio Call',
    VIDEO_CALL: 'Video Call',
};

export const REPORT_REASON_LABELS: Readonly<Record<ReportReason, string>> = {
    THREATS_OR_BLACKMAIL: 'Threats or Blackmail',
    NON_CONSENSUAL_NUDITY_OR_EXPLICIT: 'Non-Consensual Nudity or Explicit Content',
    UNDERAGE_CONCERN: 'Underage Concern',
    HARASSMENT_OR_HATE: 'Harassment or Hate Speech',
    SCAM_OR_FINANCIAL_FRAUD: 'Scam or Financial Fraud',
    FAKE_PROFILE_OR_IMPERSONATION: 'Fake Profile or Impersonation',
    SPAM_OR_SOLICITATION: 'Spam or Solicitation',
    OTHER: 'Other Safety Concern',
};

export const REPORT_REASON_OPTIONS: ReadonlyArray<{
    readonly value: ReportReason;
    readonly label: string;
    readonly description: string;
}> = [
    {
        value: 'THREATS_OR_BLACKMAIL',
        label: REPORT_REASON_LABELS.THREATS_OR_BLACKMAIL,
        description: 'Coercion, extortion, threats of harm, or intimidation.',
    },
    {
        value: 'NON_CONSENSUAL_NUDITY_OR_EXPLICIT',
        label: REPORT_REASON_LABELS.NON_CONSENSUAL_NUDITY_OR_EXPLICIT,
        description: 'Unsolicited explicit imagery or non-consensual intimate content.',
    },
    {
        value: 'UNDERAGE_CONCERN',
        label: REPORT_REASON_LABELS.UNDERAGE_CONCERN,
        description: 'Suspected minor or underage account.',
    },
    {
        value: 'HARASSMENT_OR_HATE',
        label: REPORT_REASON_LABELS.HARASSMENT_OR_HATE,
        description: 'Abusive messages, bullying, slurs, or targeted hate.',
    },
    {
        value: 'SCAM_OR_FINANCIAL_FRAUD',
        label: REPORT_REASON_LABELS.SCAM_OR_FINANCIAL_FRAUD,
        description: 'Asking for money, phishing, or fraudulent schemes.',
    },
    {
        value: 'FAKE_PROFILE_OR_IMPERSONATION',
        label: REPORT_REASON_LABELS.FAKE_PROFILE_OR_IMPERSONATION,
        description: 'Stolen photos, catfishing, or pretending to be someone else.',
    },
    {
        value: 'SPAM_OR_SOLICITATION',
        label: REPORT_REASON_LABELS.SPAM_OR_SOLICITATION,
        description: 'Unsolicited promotions, commercial links, or bot behavior.',
    },
    {
        value: 'OTHER',
        label: REPORT_REASON_LABELS.OTHER,
        description: 'Another safety or policy violation not listed above.',
    },
];

export const REPORT_DESCRIPTION_REQUIRED_SOURCES: readonly ReportSource[] = ['AUDIO_CALL', 'VIDEO_CALL'];

export function isReportDescriptionRequired(source: ReportSource, reason: ReportReason): boolean {
    return REPORT_DESCRIPTION_REQUIRED_SOURCES.includes(source) || reason === 'OTHER';
}

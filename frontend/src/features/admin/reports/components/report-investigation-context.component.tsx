import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { REPORT_REASON_LABELS, REPORT_SOURCE_LABELS } from '../../../reports/constants/report.constants';
import {
    EVIDENCE_SCAN_STATUS_LABELS,
    REPORTER_TRUST_LABELS,
    REPORT_AI_SIGNAL_LABELS,
    REPORT_CLAIM_STATUS_LABELS,
    REPORT_SEVERITY_LABELS,
    REPORT_STATUS_LABELS,
} from '../constants/admin-reports.constants';
import type { AdminReportDetailResponseDto } from '../types/admin-reports.types';
import styles from './report-detail-panels.module.css';

interface ReportInvestigationContextProps {
    detail: AdminReportDetailResponseDto;
    onSelectRelatedReport: (reportId: string) => void;
}

type HistoryTab = 'OPEN' | 'PAST';

const formatDate = (iso: string): string => {
    const parsed = new Date(iso);
    return Number.isNaN(parsed.getTime()) ? iso : parsed.toLocaleString();
};

export const ReportInvestigationContext: React.FC<ReportInvestigationContextProps> = ({
    detail,
    onSelectRelatedReport,
}) => {
    const [activeTab, setActiveTab] = useState<HistoryTab>('OPEN');
    const {
        report,
        platformContext,
        reportedUserProfile,
        reporterProfile,
        presignedEvidence,
        otherOpenReports,
        pastReportHistory,
    } = detail;

    return (
        <div className={styles.stack}>
            <section className={styles.card} aria-label="Report details and signals">
                <div className={styles.cardHeader}>
                    <h2 className={styles.cardTitle}>REPORT CONTEXT &amp; TRIAGE SIGNALS</h2>
                    <div className={styles.badgeRow}>
                        <span className={`${styles.badge} ${styles.accentBadge}`}>
                            {REPORT_SOURCE_LABELS[report.source]}
                        </span>
                        <span className={`${styles.badge} ${report.severityRank >= 4 ? styles.dangerBadge : ''}`}>
                            {REPORT_SEVERITY_LABELS[report.severityRank]}
                        </span>
                        <span className={styles.badge}>{REPORT_AI_SIGNAL_LABELS[report.aiSignal]}</span>
                        <span className={styles.badge}>{REPORTER_TRUST_LABELS[report.reporterTrustTier]}</span>
                    </div>
                </div>

                <div className={styles.metaText}>
                    REASON: <strong className={styles.value}>{REPORT_REASON_LABELS[report.reason]}</strong> · PRIORITY
                    SCORE: <strong className={styles.value}>{report.queuePriorityScore}</strong> · SUBMITTED:{' '}
                    {formatDate(report.createdAt)}
                </div>

                <div className={styles.descriptionBox}>
                    {report.description ? report.description : 'No written description was provided by the reporter.'}
                </div>

                <div className={styles.profilesGrid}>
                    <div className={styles.subCard}>
                        <span className={styles.label}>REPORTED USER</span>
                        <span className={styles.profileName}>
                            {reportedUserProfile?.displayName ?? report.reportedUserId}
                        </span>
                        <span className={styles.metaText}>ID: {report.reportedUserId}</span>
                        {reportedUserProfile && (
                            <div className={styles.badgeRow}>
                                <span
                                    className={`${styles.badge} ${reportedUserProfile.isKycVerified ? styles.activeBadge : ''}`}
                                >
                                    {reportedUserProfile.isKycVerified ? 'KYC VERIFIED' : 'KYC UNVERIFIED'}
                                </span>
                                <span className={styles.badge}>
                                    {reportedUserProfile.isInteractable ? 'INTERACTABLE' : 'RESTRICTED'}
                                </span>
                            </div>
                        )}
                    </div>

                    <div className={styles.subCard}>
                        <span className={styles.label}>REPORTER</span>
                        <span className={styles.profileName}>{reporterProfile?.displayName ?? report.reporterId}</span>
                        <span className={styles.metaText}>ID: {report.reporterId}</span>
                        {reporterProfile && (
                            <div className={styles.badgeRow}>
                                <span
                                    className={`${styles.badge} ${reporterProfile.isKycVerified ? styles.activeBadge : ''}`}
                                >
                                    {reporterProfile.isKycVerified ? 'KYC VERIFIED' : 'KYC UNVERIFIED'}
                                </span>
                            </div>
                        )}
                    </div>
                </div>

                {platformContext && (platformContext.conversation || platformContext.call) && (
                    <div className={styles.subCard}>
                        <span className={styles.label}>PLATFORM INTERACTION CONTEXT</span>
                        {platformContext.conversation && (
                            <div className={styles.metaText}>
                                CONVERSATION {platformContext.conversation.conversationId} · STATUS:{' '}
                                {platformContext.conversation.status}
                                {platformContext.conversation.lastMessageAt
                                    ? ` · LAST MESSAGE: ${formatDate(platformContext.conversation.lastMessageAt)}`
                                    : ''}
                            </div>
                        )}
                        {platformContext.call && (
                            <div className={styles.metaText}>
                                {platformContext.call.callType} CALL {platformContext.call.callId} · STATUS:{' '}
                                {platformContext.call.status} · DURATION: {platformContext.call.durationSeconds}s
                                {platformContext.call.endReason ? ` · END: ${platformContext.call.endReason}` : ''}
                            </div>
                        )}
                    </div>
                )}
            </section>

            <section className={styles.card} aria-label="Submitted evidence">
                <div className={styles.cardHeader}>
                    <h2 className={styles.cardTitle}>SUBMITTED EVIDENCE ({presignedEvidence.length})</h2>
                </div>
                {presignedEvidence.length === 0 ? (
                    <div className={styles.metaText}>No evidence attachments were uploaded with this report.</div>
                ) : (
                    <div className={styles.evidenceList}>
                        {presignedEvidence.map((item, idx) => (
                            <div key={`${item.s3Key}-${idx}`} className={styles.evidenceRow}>
                                <div className={styles.badgeRow}>
                                    <span className={styles.metaText}>
                                        {item.mimeType} · {Math.max(1, Math.round(item.sizeBytes / 1024))} KiB
                                    </span>
                                    <span
                                        className={`${styles.badge} ${item.scanStatus === 'CLEAN' ? styles.activeBadge : item.scanStatus === 'QUARANTINED' ? styles.dangerBadge : ''}`}
                                    >
                                        {EVIDENCE_SCAN_STATUS_LABELS[item.scanStatus]}
                                    </span>
                                </div>
                                {item.downloadUrl ? (
                                    <a
                                        href={item.downloadUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={styles.downloadLink}
                                    >
                                        DOWNLOAD ATTACHMENT
                                    </a>
                                ) : (
                                    <span className={styles.metaText}>DOWNLOAD UNAVAILABLE</span>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </section>

            <section className={styles.card} aria-label="Related reports and user history">
                <div className={styles.tabs} role="tablist">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'OPEN'}
                        className={`${styles.tabBtn} ${activeTab === 'OPEN' ? styles.tabBtnActive : ''}`}
                        onClick={() => setActiveTab('OPEN')}
                    >
                        OTHER OPEN REPORTS ({otherOpenReports.length})
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'PAST'}
                        className={`${styles.tabBtn} ${activeTab === 'PAST' ? styles.tabBtnActive : ''}`}
                        onClick={() => setActiveTab('PAST')}
                    >
                        PAST HISTORY ({pastReportHistory.length})
                    </button>
                </div>

                <AnimatePresence mode="wait">
                    <motion.div
                        key={activeTab}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.16 }}
                    >
                        {activeTab === 'OPEN' ? (
                            otherOpenReports.length === 0 ? (
                                <div className={styles.metaText}>No other open reports against this user.</div>
                            ) : (
                                <div className={styles.historyList}>
                                    {otherOpenReports.map((item) => (
                                        <button
                                            key={item.id}
                                            type="button"
                                            className={styles.historyItem}
                                            onClick={() => onSelectRelatedReport(item.id)}
                                        >
                                            <div>
                                                <div className={styles.profileName}>{item.reportCode}</div>
                                                <div className={styles.metaText}>
                                                    {REPORT_REASON_LABELS[item.reason]} · {formatDate(item.createdAt)}
                                                </div>
                                            </div>
                                            <span
                                                className={`${styles.badge} ${item.claimDetails.status === 'CLAIMED' ? styles.accentBadge : ''}`}
                                            >
                                                {REPORT_CLAIM_STATUS_LABELS[item.claimDetails.status]}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            )
                        ) : pastReportHistory.length === 0 ? (
                            <div className={styles.metaText}>No previously resolved reports for this user.</div>
                        ) : (
                            <div className={styles.historyList}>
                                {pastReportHistory.map((item) => (
                                    <button
                                        key={item.id}
                                        type="button"
                                        className={styles.historyItem}
                                        onClick={() => onSelectRelatedReport(item.id)}
                                    >
                                        <div>
                                            <div className={styles.profileName}>{item.reportCode}</div>
                                            <div className={styles.metaText}>
                                                {REPORT_REASON_LABELS[item.reason]} · {formatDate(item.createdAt)}
                                            </div>
                                        </div>
                                        <span className={styles.badge}>
                                            {item.resolution?.actionTaken ?? REPORT_STATUS_LABELS[item.status]}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </motion.div>
                </AnimatePresence>
            </section>
        </div>
    );
};

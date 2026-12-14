import React, { useState } from 'react';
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
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <section className={styles.panelCard} aria-label="Report details and signals">
                <div className={styles.panelHeader}>
                    <h2 className={styles.panelTitle}>Report Context &amp; Triage Signals</h2>
                    <div className={styles.badgeRow}>
                        <span className={styles.badge}>{REPORT_SOURCE_LABELS[report.source]}</span>
                        <span className={styles.badge}>{REPORT_SEVERITY_LABELS[report.severityRank]}</span>
                        <span className={styles.badge}>{REPORT_AI_SIGNAL_LABELS[report.aiSignal]}</span>
                        <span className={styles.badge}>{REPORTER_TRUST_LABELS[report.reporterTrustTier]}</span>
                    </div>
                </div>

                <div className={styles.metaText}>
                    Reason: <strong>{REPORT_REASON_LABELS[report.reason]}</strong> · Priority Score:{' '}
                    <strong>{report.queuePriorityScore}</strong> · Submitted: {formatDate(report.createdAt)}
                </div>

                <div className={styles.descriptionBox}>
                    {report.description ? report.description : 'No written description was provided by the reporter.'}
                </div>

                <div className={styles.profilesGrid}>
                    <div className={styles.subCard}>
                        <span className={styles.subCardTitle}>Reported User</span>
                        <span className={styles.profileName}>
                            {reportedUserProfile?.displayName ?? report.reportedUserId}
                        </span>
                        <span className={styles.metaText}>ID: {report.reportedUserId}</span>
                        {reportedUserProfile && (
                            <div className={styles.badgeRow}>
                                <span className={styles.badge}>
                                    {reportedUserProfile.isKycVerified ? 'KYC Verified' : 'KYC Unverified'}
                                </span>
                                <span className={styles.badge}>
                                    {reportedUserProfile.isInteractable ? 'Interactable' : 'Restricted'}
                                </span>
                            </div>
                        )}
                    </div>

                    <div className={styles.subCard}>
                        <span className={styles.subCardTitle}>Reporter</span>
                        <span className={styles.profileName}>{reporterProfile?.displayName ?? report.reporterId}</span>
                        <span className={styles.metaText}>ID: {report.reporterId}</span>
                        {reporterProfile && (
                            <div className={styles.badgeRow}>
                                <span className={styles.badge}>
                                    {reporterProfile.isKycVerified ? 'KYC Verified' : 'KYC Unverified'}
                                </span>
                            </div>
                        )}
                    </div>
                </div>

                {platformContext && (platformContext.conversation || platformContext.call) && (
                    <div className={styles.subCard}>
                        <span className={styles.subCardTitle}>Platform Interaction Context</span>
                        {platformContext.conversation && (
                            <div className={styles.metaText}>
                                Conversation {platformContext.conversation.conversationId} · Status:{' '}
                                {platformContext.conversation.status}
                                {platformContext.conversation.lastMessageAt
                                    ? ` · Last message: ${formatDate(platformContext.conversation.lastMessageAt)}`
                                    : ''}
                            </div>
                        )}
                        {platformContext.call && (
                            <div className={styles.metaText}>
                                {platformContext.call.callType} Call {platformContext.call.callId} · Status:{' '}
                                {platformContext.call.status} · Duration: {platformContext.call.durationSeconds}s
                                {platformContext.call.endReason ? ` · End: ${platformContext.call.endReason}` : ''}
                            </div>
                        )}
                    </div>
                )}
            </section>

            <section className={styles.panelCard} aria-label="Submitted evidence">
                <div className={styles.panelHeader}>
                    <h2 className={styles.panelTitle}>Submitted Evidence ({presignedEvidence.length})</h2>
                </div>
                {presignedEvidence.length === 0 ? (
                    <div className={styles.metaText}>No evidence attachments were uploaded with this report.</div>
                ) : (
                    <div className={styles.evidenceList}>
                        {presignedEvidence.map((item, idx) => (
                            <div key={`${item.s3Key}-${idx}`} className={styles.evidenceRow}>
                                <div>
                                    <div className={styles.metaText}>
                                        {item.mimeType} · {Math.max(1, Math.round(item.sizeBytes / 1024))} KiB
                                    </div>
                                    <span className={styles.badge}>{EVIDENCE_SCAN_STATUS_LABELS[item.scanStatus]}</span>
                                </div>
                                {item.downloadUrl ? (
                                    <a
                                        href={item.downloadUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={styles.downloadLink}
                                    >
                                        Download Attachment
                                    </a>
                                ) : (
                                    <span className={styles.metaText}>Download unavailable</span>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </section>

            <section className={styles.panelCard} aria-label="Related reports and user history">
                <div className={styles.tabs} role="tablist">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'OPEN'}
                        className={`${styles.tabBtn} ${activeTab === 'OPEN' ? styles.tabBtnActive : ''}`}
                        onClick={() => setActiveTab('OPEN')}
                    >
                        Other Open Reports ({otherOpenReports.length})
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'PAST'}
                        className={`${styles.tabBtn} ${activeTab === 'PAST' ? styles.tabBtnActive : ''}`}
                        onClick={() => setActiveTab('PAST')}
                    >
                        Past History ({pastReportHistory.length})
                    </button>
                </div>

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
                                    <span className={styles.badge}>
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
            </section>
        </div>
    );
};

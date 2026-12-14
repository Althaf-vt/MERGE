import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAppSelector } from '../../../../app/hooks';
import { AdminPageTransition } from '../../../../shared/admin/components/admin-page-transition.component';
import { ADMIN_PERMISSIONS, ADMIN_ROLES } from '../../../../shared/admin/constants/admin-rbac.constants';
import { APP_ROUTES } from '../../../../shared/constants/app-routes.constant';
import { getErrorMessage } from '../../../../shared/utils/error.util';
import {
    useClaimAdminReportMutation,
    useGetAdminReportDetailQuery,
    useReleaseAdminReportClaimMutation,
    useResolveAdminReportMutation,
    useTakeoverAdminReportClaimMutation,
} from '../api/admin-reports.api';
import {
    ReportActionConfirmModal,
    type PendingReportConfirmAction,
} from '../components/report-action-confirm-modal.component';
import { ReportInvestigationContext } from '../components/report-investigation-context.component';
import { ReportResolutionPanel } from '../components/report-resolution-panel.component';
import styles from './admin-report-detail.module.css';

const SUCCESS_BANNER_TIMEOUT_MS = 4000;

export const AdminReportDetailPage: React.FC = () => {
    const { id: reportId = '' } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const admin = useAppSelector((state) => state.adminAuth.admin);

    const [actionError, setActionError] = useState<string | null>(null);
    const [actionSuccess, setActionSuccess] = useState<string | null>(null);
    const [pendingConfirm, setPendingConfirm] = useState<PendingReportConfirmAction | null>(null);

    useEffect(() => {
        if (!actionSuccess) {
            return;
        }
        const timer = setTimeout(() => setActionSuccess(null), SUCCESS_BANNER_TIMEOUT_MS);
        return () => clearTimeout(timer);
    }, [actionSuccess]);

    const isSuperAdmin = admin?.role === ADMIN_ROLES.SUPER_ADMIN;
    const canManage = useMemo(() => {
        if (!admin) return false;
        if (isSuperAdmin) return true;
        return (admin.permissions || []).includes(ADMIN_PERMISSIONS.REPORTS_MANAGE);
    }, [admin, isSuperAdmin]);

    const {
        data: detailResponse,
        isLoading,
        isError,
        error,
    } = useGetAdminReportDetailQuery(reportId, {
        skip: !reportId,
    });

    const [claimReport, { isLoading: isClaiming }] = useClaimAdminReportMutation();
    const [releaseClaim, { isLoading: isReleasing }] = useReleaseAdminReportClaimMutation();
    const [takeoverClaim, { isLoading: isTakingOver }] = useTakeoverAdminReportClaimMutation();
    const [resolveReport, { isLoading: isResolving }] = useResolveAdminReportMutation();

    const isMutating = isClaiming || isReleasing || isTakingOver || isResolving;
    const detail = detailResponse?.data;

    const handleConfirmAction = async (action: PendingReportConfirmAction) => {
        if (!reportId) return;
        setActionError(null);
        setActionSuccess(null);

        try {
            switch (action.type) {
                case 'CLAIM':
                    await claimReport(reportId).unwrap();
                    setActionSuccess('Report claimed for investigation.');
                    break;
                case 'RELEASE':
                    await releaseClaim(reportId).unwrap();
                    setActionSuccess('Report claim released back to the queue.');
                    break;
                case 'TAKEOVER':
                    await takeoverClaim(reportId).unwrap();
                    setActionSuccess('Claim taken over. You now own this investigation.');
                    break;
                case 'RESOLVE': {
                    const res = await resolveReport({ reportId, payload: action.payload }).unwrap();
                    const closedCount = res.data?.bulkClosedReportIds.length ?? 0;
                    setActionSuccess(
                        closedCount > 0
                            ? `Report resolved and ${closedCount} related unclaimed report(s) bulk-closed.`
                            : 'Report resolved successfully.',
                    );
                    break;
                }
            }
            setPendingConfirm(null);
        } catch (err: unknown) {
            setPendingConfirm(null);
            setActionError(getErrorMessage(err, 'Moderation action failed.'));
        }
    };

    const reportedUserLabel = detail?.reportedUserProfile?.displayName ?? detail?.report.reportedUserId ?? '';

    return (
        <AdminPageTransition className={styles.container}>
            <header className={styles.header}>
                <div className={styles.headerLeft}>
                    <button type="button" className={styles.backBtn} onClick={() => navigate(APP_ROUTES.ADMIN.REPORTS)}>
                        ← BACK TO QUEUE
                    </button>
                    <div>
                        <h1 className={styles.title}>{detail ? detail.report.reportCode : 'REPORT INVESTIGATION'}</h1>
                        <p className={styles.subtitle}>SAFETY REPORT CONTEXT, EVIDENCE &amp; HUMAN ADJUDICATION.</p>
                    </div>
                </div>

                {detail && (
                    <div className={styles.headerBadges}>
                        <span className={styles.badge}>{detail.openReportCount} OPEN ON USER</span>
                        {detail.isUrgentUnclaimed && (
                            <span className={`${styles.badge} ${styles.urgentBadge}`}>URGENT SLA</span>
                        )}
                    </div>
                )}
            </header>

            <AnimatePresence>
                {actionError && (
                    <motion.div
                        key="action-error"
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.18 }}
                        className={styles.errorBanner}
                        role="alert"
                    >
                        <span>{actionError}</span>
                        <button
                            type="button"
                            className={styles.bannerCloseBtn}
                            onClick={() => setActionError(null)}
                            aria-label="Dismiss error"
                        >
                            &times;
                        </button>
                    </motion.div>
                )}

                {actionSuccess && (
                    <motion.div
                        key="action-success"
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.18 }}
                        className={styles.successBanner}
                        role="status"
                    >
                        <span>{actionSuccess}</span>
                        <button
                            type="button"
                            className={styles.bannerCloseBtn}
                            onClick={() => setActionSuccess(null)}
                            aria-label="Dismiss success message"
                        >
                            &times;
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>

            {isLoading ? (
                <div className={styles.loadingBox}>INITIALIZING REPORT INVESTIGATION STREAM...</div>
            ) : isError || !detail ? (
                <div className={styles.errorBanner} role="alert">
                    {getErrorMessage(error, 'Report details could not be loaded.')}
                </div>
            ) : (
                <div className={styles.grid}>
                    <ReportInvestigationContext
                        detail={detail}
                        onSelectRelatedReport={(relatedId) => navigate(APP_ROUTES.ADMIN.REPORT_DETAIL(relatedId))}
                    />
                    <ReportResolutionPanel
                        detail={detail}
                        currentAdminId={admin?.id ?? ''}
                        isSuperAdmin={isSuperAdmin}
                        canManage={canManage}
                        isMutating={isMutating}
                        onClaim={() => {
                            setPendingConfirm({ type: 'CLAIM' });
                            return Promise.resolve();
                        }}
                        onRelease={() => {
                            setPendingConfirm({ type: 'RELEASE' });
                            return Promise.resolve();
                        }}
                        onTakeover={() => {
                            setPendingConfirm({ type: 'TAKEOVER' });
                            return Promise.resolve();
                        }}
                        onResolve={(payload) => {
                            setPendingConfirm({ type: 'RESOLVE', payload });
                            return Promise.resolve();
                        }}
                    />
                </div>
            )}

            <AnimatePresence>
                {pendingConfirm && detail && (
                    <ReportActionConfirmModal
                        action={pendingConfirm}
                        reportCode={detail.report.reportCode}
                        reportedUserLabel={reportedUserLabel}
                        isSubmitting={isMutating}
                        onCancel={() => setPendingConfirm(null)}
                        onConfirm={handleConfirmAction}
                    />
                )}
            </AnimatePresence>
        </AdminPageTransition>
    );
};

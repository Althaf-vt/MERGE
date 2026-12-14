import React, { useMemo, useState } from 'react';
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
import { ReportInvestigationContext } from '../components/report-investigation-context.component';
import { ReportResolutionPanel } from '../components/report-resolution-panel.component';
import type { ResolveReportPayload } from '../types/admin-reports.types';
import styles from './admin-report-detail.module.css';

export const AdminReportDetailPage: React.FC = () => {
    const { id: reportId = '' } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const admin = useAppSelector((state) => state.adminAuth.admin);

    const [actionError, setActionError] = useState<string | null>(null);
    const [actionSuccess, setActionSuccess] = useState<string | null>(null);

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

    const handleClaim = async () => {
        if (!reportId) return;
        setActionError(null);
        setActionSuccess(null);
        try {
            await claimReport(reportId).unwrap();
            setActionSuccess('Report claimed for investigation.');
        } catch (err: unknown) {
            setActionError(getErrorMessage(err, 'Failed to claim report.'));
        }
    };

    const handleRelease = async () => {
        if (!reportId) return;
        setActionError(null);
        setActionSuccess(null);
        try {
            await releaseClaim(reportId).unwrap();
            setActionSuccess('Report claim released back to the queue.');
        } catch (err: unknown) {
            setActionError(getErrorMessage(err, 'Failed to release claim.'));
        }
    };

    const handleTakeover = async () => {
        if (!reportId) return;
        setActionError(null);
        setActionSuccess(null);
        try {
            await takeoverClaim(reportId).unwrap();
            setActionSuccess('Claim taken over. You now own this investigation.');
        } catch (err: unknown) {
            setActionError(getErrorMessage(err, 'Failed to take over claim.'));
        }
    };

    const handleResolve = async (payload: ResolveReportPayload) => {
        if (!reportId) return;
        setActionError(null);
        setActionSuccess(null);
        try {
            const res = await resolveReport({ reportId, payload }).unwrap();
            const closedCount = res.data?.bulkClosedReportIds.length ?? 0;
            setActionSuccess(
                closedCount > 0
                    ? `Report resolved and ${closedCount} related unclaimed report(s) bulk-closed.`
                    : 'Report resolved successfully.',
            );
        } catch (err: unknown) {
            setActionError(getErrorMessage(err, 'Failed to resolve report.'));
        }
    };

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

            {actionError && (
                <div className={styles.errorBanner} role="alert">
                    {actionError}
                </div>
            )}

            {actionSuccess && (
                <div className={styles.successBanner} role="status">
                    {actionSuccess}
                </div>
            )}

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
                        onClaim={handleClaim}
                        onRelease={handleRelease}
                        onTakeover={handleTakeover}
                        onResolve={handleResolve}
                    />
                </div>
            )}
        </AdminPageTransition>
    );
};

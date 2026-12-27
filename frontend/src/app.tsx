import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useTimezoneSync } from './features/auth/hooks/use-timezone-sync.hook';
import { RegisterPage } from './features/auth/pages/register.page';
import { LoginPage } from './features/auth/pages/login.page';
import { KycPage } from './features/onboarding/Pages/kyc.page';
import { MobileHandoff } from './features/onboarding/Pages/mobile-handoff.component';
import { PersistLogin } from './features/auth/components/persist-login.component';
import { PublicRoute } from './features/auth/components/public-route.component';
import { PersonaPage } from './features/onboarding/Pages/persona.page';
import { LifestylePage } from './features/onboarding/Pages/lifestyle.page';
import { PreferencesPage } from './features/onboarding/Pages/preferences.page';
import { GenerateBioPage } from './features/onboarding/Pages/generate-bio.page';

// Guards & Post-Onboarding Pages
import { OnboardingGuard } from './features/onboarding/components/onboarding-guard.component';
import { LandingComponent } from './features/onboarding/components/landing-page.component';
import { ProfileLivePage } from './features/onboarding/components/profile-live.page';
import { ForgotPasswordPage } from './features/auth/pages/forgot-password.page';
import { GlobalLayout } from './shared/components/layouts/global.layout.component';
import { ProtectedRoute } from './features/auth/components/protected-route.component';
import { UserMaintenanceGate } from './shared/components/maintenance/user-maintenance-gate.component';
import { AdminForgotPasswordPage } from './features/admin/auth/pages/admin-forgot-password.page';

import { AdminLoginPage } from './features/admin/auth/pages/admin-login.page';
import { AdminProtectedRoute } from './features/admin/auth/components/admin-protected-route.component';
import { AdminLayout } from './features/admin/dashboard/components/admin.layout';
import { AdminDashboardPage } from './features/admin/dashboard/pages/admin-dashboard.page';
import { AdminAuditLogsPage } from './features/admin/audit-logs/pages/admin-audit-logs.page';
import { AdminKnowledgeDocumentsPage } from './features/admin/knowledge-documents/pages/AdminKnowledgeDocumentsPage';
import { AdminPersistLogin } from './features/admin/auth/components/admin-persist-login.component';
import { AdminPublicRoute } from './features/admin/auth/components/admin-public-route.component';
import { AdminUsersPage } from './features/admin/users/pages/admin-users.page';
import { AdminUserDetailsPage } from './features/admin/users/pages/admin-user-details.page';
import { CastingDirectorPage } from './features/casting-director/pages/casting-director.page';
import { AdminAcceptInvitePage } from './features/admin/management/pages/accept-invite.page';
import { AdminManagementPage } from './features/admin/management/pages/admin-management.page';
import { AdminDetailsPage } from './features/admin/management/pages/admin-details.page';
import { ProfileLayout } from './features/profile/components/profile.layout';
import { EditProfilePage } from './features/profile/pages/edit-profile.page';
import { ProfilePhotosPage } from './features/profile/pages/profile-photos.page';
import { UserPreferencesPage } from './features/profile/pages/user-preferences.page';
import { MedicalRecordsPage } from './features/profile/pages/medical-records.page';
import { PrivacyPage } from './features/profile/pages/privacy.page';
import { SecurityPage } from './features/profile/pages/security.page';
import { V2PlaceholderPage } from './features/profile/pages/v2-placeholder.page';
import { ActivityPage } from './features/profile/pages/activity.page';
import { BlockedUsersPage } from './features/profile/pages/blocked-users.page';
import { PhotoVerificationPage } from './features/admin/photo-verification/pages/photo-verification.page';
import { KycEscalationPage } from './features/admin/kyc-escalation/pages/kyc-escalation.page';
import { ScenePartnerManagementPage } from './features/admin/scene-partner/pages/scene-partner-management.page';
import { ScenarioDetailPage } from './features/admin/scene-partner/pages/scenario-detail.page';
import { AdminLumenManagementPage } from './features/admin/lumen/pages/admin-lumen-management.page';
import { AdminBillingManagementPage } from './features/admin/billing';
import { AdminSupportPortalPage } from './features/admin/support/pages/admin-support-portal.page';
import { AdminSupportTicketDetailPage } from './features/admin/support/pages/admin-support-ticket-detail.page';
import { AdminReportsQueuePage } from './features/admin/reports/pages/admin-reports-queue.page';
import { AdminReportDetailPage } from './features/admin/reports/pages/admin-report-detail.page';
import { SystemSettingsPage } from './features/admin/settings/pages/system-settings.page';
import { AdminAccountPage } from './features/admin/account/pages/admin-account.page';
import { APP_ROUTES } from './shared/constants/app-routes.constant';
import { DiscoveryPage } from './features/discovery/pages/discovery.page';
import { DiscoveryProfilePage } from './features/discovery/pages/discovery-profile.page';
import { ConnectionsPage } from './features/connections/pages/connections.page';
import { ChatInboxPage } from './features/chat/pages/chat-inbox.page';
import { ScenePartnerPage } from './features/scene-partner/pages/scene-partner.page';
import { LumenInboxPage } from './features/lumen/pages/lumen-inbox.page';
import { LumenDetailPage } from './features/lumen/pages/lumen-detail.page';
import { SupportCenterPage } from './features/support/pages/support-center.page';
import { SupportTicketDetailPage } from './features/support/pages/support-ticket-detail.page';
import { SupportAppealPage } from './features/support/pages/support-appeal.page';
import { PwaInstallPrompt } from './shared/components/ui/pwa-install-prompt/pwa-install-prompt.component';
import { PwaUpdateBanner } from './shared/components/ui/pwa-update-banner/pwa-update-banner.component';
import {
    SubscriptionCreditsPage,
    ManageSubscriptionPage,
    BillingHistoryPage,
    CreditHistoryPage,
} from './features/billing';

export const App = () => {
    useTimezoneSync();

    return (
        <>
            <BrowserRouter>
                <Routes>
                    {/* =========================================
                    ADMIN PORTAL 
                ========================================= */}
                    <Route element={<AdminPersistLogin />}>
                        <Route element={<AdminPublicRoute />}>
                            <Route path="/admin/login" element={<AdminLoginPage />} />
                            <Route path="/admin/forgot-password" element={<AdminForgotPasswordPage />} />
                            <Route path="/admin/accept-invite" element={<AdminAcceptInvitePage />} />
                        </Route>
                        <Route element={<AdminProtectedRoute />}>
                            <Route element={<AdminLayout />}>
                                <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
                                <Route path="/admin/users" element={<AdminUsersPage />} />
                                <Route path="/admin/users/:id" element={<AdminUserDetailsPage />} />
                                <Route path="/admin/management" element={<AdminManagementPage />} />
                                <Route path="/admin/management/:id" element={<AdminDetailsPage />} />
                                <Route path="/admin/photo-verification" element={<PhotoVerificationPage />} />
                                <Route path="/admin/kyc-escalations" element={<KycEscalationPage />} />
                                <Route path="/admin/kyc-escalation" element={<KycEscalationPage />} />
                                <Route path="/admin/scene-partner" element={<ScenePartnerManagementPage />} />
                                <Route path="/admin/scene-partner/scenarios/:id" element={<ScenarioDetailPage />} />
                                <Route path={APP_ROUTES.ADMIN.LUMEN} element={<AdminLumenManagementPage />} />
                                <Route
                                    path={APP_ROUTES.ADMIN.KNOWLEDGE_DOCUMENTS}
                                    element={<AdminKnowledgeDocumentsPage />}
                                />
                                <Route path="/admin/billing" element={<AdminBillingManagementPage />} />
                                <Route path={APP_ROUTES.ADMIN.SUPPORT} element={<AdminSupportPortalPage />} />
                                <Route
                                    path={APP_ROUTES.ADMIN.SUPPORT_TICKET_DETAIL(':id')}
                                    element={<AdminSupportTicketDetailPage />}
                                />
                                <Route path={APP_ROUTES.ADMIN.REPORTS} element={<AdminReportsQueuePage />} />
                                <Route
                                    path={APP_ROUTES.ADMIN.REPORT_DETAIL(':id')}
                                    element={<AdminReportDetailPage />}
                                />
                                <Route path={APP_ROUTES.ADMIN.SETTINGS} element={<SystemSettingsPage />} />
                                <Route path={APP_ROUTES.ADMIN.ACCOUNT} element={<AdminAccountPage />} />
                                <Route path={APP_ROUTES.ADMIN.AUDIT_LOGS} element={<AdminAuditLogsPage />} />
                            </Route>
                        </Route>
                    </Route>

                    {/* =========================================
                    USER FACING PLATFORM
                    ========================================= */}
                    <Route element={<PersistLogin />}>
                        <Route element={<UserMaintenanceGate />}>
                            {/* Public & Landing Routes */}
                            <Route element={<GlobalLayout />}>
                                <Route path={APP_ROUTES.PUBLIC.LANDING} element={<LandingComponent />} />

                                <Route element={<PublicRoute />}>
                                    <Route path={APP_ROUTES.PUBLIC.REGISTER} element={<RegisterPage />} />
                                    <Route path={APP_ROUTES.PUBLIC.LOGIN} element={<LoginPage />} />
                                    <Route path={APP_ROUTES.PUBLIC.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
                                </Route>

                                <Route path={APP_ROUTES.PUBLIC.MOBILE_HANDOFF} element={<MobileHandoff />} />
                                <Route path={APP_ROUTES.SUPPORT.APPEAL} element={<SupportAppealPage />} />
                            </Route>

                            {/* Protected Routes */}
                            <Route element={<ProtectedRoute />}>
                                <Route element={<GlobalLayout />}>
                                    {/* Post-onboarding success page */}
                                    <Route path={APP_ROUTES.APP.PROFILE_LIVE} element={<ProfileLivePage />} />
                                    <Route path={APP_ROUTES.APP.CASTING_DIRECTOR} element={<CastingDirectorPage />} />
                                    <Route path={APP_ROUTES.APP.DISCOVERY} element={<DiscoveryPage />} />
                                    <Route
                                        path={APP_ROUTES.APP.DISCOVERY_PROFILE(':candidateId')}
                                        element={<DiscoveryProfilePage />}
                                    />
                                    <Route path={APP_ROUTES.APP.CONNECTIONS} element={<ConnectionsPage />} />
                                    <Route path={APP_ROUTES.APP.MESSAGES} element={<ChatInboxPage />} />
                                    <Route
                                        path={APP_ROUTES.APP.MESSAGE_THREAD(':conversationId')}
                                        element={<ChatInboxPage />}
                                    />
                                    <Route path={APP_ROUTES.APP.SCENE_PARTNER} element={<ScenePartnerPage />} />
                                    <Route path={APP_ROUTES.APP.LUMEN} element={<LumenInboxPage />} />
                                    <Route path={APP_ROUTES.APP.LUMEN_DETAIL(':id')} element={<LumenDetailPage />} />
                                    <Route path={APP_ROUTES.SUPPORT.CENTER} element={<SupportCenterPage />} />
                                    <Route
                                        path={APP_ROUTES.SUPPORT.TICKET_DETAIL(':ticketId')}
                                        element={<SupportTicketDetailPage />}
                                    />

                                    {/* USER PROFILE MANAGEMENT ROUTES */}
                                    <Route path={APP_ROUTES.PROFILE.ROOT} element={<ProfileLayout />}>
                                        <Route index element={<Navigate to={APP_ROUTES.PROFILE.EDIT} replace />} />
                                        <Route path={APP_ROUTES.PROFILE.EDIT} element={<EditProfilePage />} />
                                        <Route path={APP_ROUTES.PROFILE.PHOTOS} element={<ProfilePhotosPage />} />
                                        <Route
                                            path={APP_ROUTES.PROFILE.PREFERENCES}
                                            element={<UserPreferencesPage />}
                                        />
                                        <Route path={APP_ROUTES.PROFILE.MEDICAL} element={<MedicalRecordsPage />} />
                                        <Route path={APP_ROUTES.PROFILE.PRIVACY} element={<PrivacyPage />} />
                                        <Route path={APP_ROUTES.PROFILE.SECURITY} element={<SecurityPage />} />
                                        <Route path={APP_ROUTES.PROFILE.ACTIVITY} element={<ActivityPage />} />
                                        <Route
                                            path={APP_ROUTES.PROFILE.INSIGHTS}
                                            element={
                                                <V2PlaceholderPage
                                                    title="Profile Insights"
                                                    subtitle="Understand how others perceive your profile."
                                                />
                                            }
                                        />
                                        <Route
                                            path={APP_ROUTES.PROFILE.ANALYTICS}
                                            element={
                                                <V2PlaceholderPage
                                                    title="Advanced Analytics"
                                                    subtitle="Deep dive into your matching metrics."
                                                />
                                            }
                                        />
                                        <Route path={APP_ROUTES.PROFILE.BLOCKED} element={<BlockedUsersPage />} />
                                        <Route
                                            path={APP_ROUTES.PROFILE.BILLING}
                                            element={<SubscriptionCreditsPage />}
                                        />
                                        <Route
                                            path={APP_ROUTES.PROFILE.MANAGE_BILLING}
                                            element={<ManageSubscriptionPage />}
                                        />
                                        <Route
                                            path={APP_ROUTES.PROFILE.BILLING_HISTORY}
                                            element={<BillingHistoryPage />}
                                        />
                                        <Route
                                            path={APP_ROUTES.PROFILE.CREDIT_HISTORY}
                                            element={<CreditHistoryPage />}
                                        />
                                    </Route>

                                    {/* ONBOARDING ROUTES
                                Nested inside OnboardingGuard so completed users are automatically redirected to /profile-live */}
                                    <Route element={<OnboardingGuard />}>
                                        <Route path={APP_ROUTES.ONBOARDING.KYC} element={<KycPage />} />
                                        <Route path={APP_ROUTES.ONBOARDING.PROFILE} element={<PersonaPage />} />
                                        <Route path={APP_ROUTES.ONBOARDING.LIFESTYLE} element={<LifestylePage />} />
                                        <Route path={APP_ROUTES.ONBOARDING.PREFERENCES} element={<PreferencesPage />} />
                                        <Route path={APP_ROUTES.ONBOARDING.BIO} element={<GenerateBioPage />} />
                                    </Route>
                                </Route>
                            </Route>

                            {/* Catch-all */}
                            <Route path="*" element={<div>404 - Page Not Found</div>} />
                        </Route>
                    </Route>
                </Routes>
            </BrowserRouter>
            <PwaInstallPrompt />
            <PwaUpdateBanner />
        </>
    );
};

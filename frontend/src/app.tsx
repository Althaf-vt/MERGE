import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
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
import { AdminBillingManagementPage } from './features/admin/billing';
import { SystemSettingsPage } from './features/admin/settings/pages/system-settings.page';
import { AdminAccountPage } from './features/admin/account/pages/admin-account.page';
import { APP_ROUTES } from './shared/constants/app-routes.constant';
import { DiscoveryPage } from './features/discovery/pages/discovery.page';
import { DiscoveryProfilePage } from './features/discovery/pages/discovery-profile.page';
import { ConnectionsPage } from './features/connections/pages/connections.page';
import { ScenePartnerPage } from './features/scene-partner/pages/scene-partner.page';
import {
    SubscriptionCreditsPage,
    ManageSubscriptionPage,
    BillingHistoryPage,
    CreditHistoryPage,
} from './features/billing';

export const App = () => {
    return (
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
                            <Route path="/admin/billing" element={<AdminBillingManagementPage />} />
                            <Route path={APP_ROUTES.ADMIN.SETTINGS} element={<SystemSettingsPage />} />
                            <Route path={APP_ROUTES.ADMIN.ACCOUNT} element={<AdminAccountPage />} />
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
                            <Route path="/" element={<LandingComponent />} />

                            <Route element={<PublicRoute />}>
                                <Route path="/register" element={<RegisterPage />} />
                                <Route path="/login" element={<LoginPage />} />
                                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                            </Route>

                            <Route path="/handoff" element={<MobileHandoff />} />
                        </Route>

                        {/* Protected Routes */}
                        <Route element={<ProtectedRoute />}>
                            <Route element={<GlobalLayout />}>
                                {/* Post-onboarding success page */}
                                <Route path="/profile-live" element={<ProfileLivePage />} />
                                <Route path="/casting-director" element={<CastingDirectorPage />} />
                                <Route path="/discovery" element={<DiscoveryPage />} />
                                <Route path="/discovery/profile/:candidateId" element={<DiscoveryProfilePage />} />
                                <Route path="/connections" element={<ConnectionsPage />} />
                                <Route path="/scene-partner" element={<ScenePartnerPage />} />

                                {/* USER PROFILE MANAGEMENT ROUTES */}
                                <Route path="/profile" element={<ProfileLayout />}>
                                    <Route index element={<Navigate to="/profile/edit" replace />} />
                                    <Route path="edit" element={<EditProfilePage />} />
                                    <Route path="photos" element={<ProfilePhotosPage />} />
                                    <Route path="/profile/preferences" element={<UserPreferencesPage />} />
                                    <Route path="/profile/medical" element={<MedicalRecordsPage />} />
                                    <Route path="/profile/privacy" element={<PrivacyPage />} />
                                    <Route path="/profile/security" element={<SecurityPage />} />
                                    <Route path="activity" element={<ActivityPage />} />
                                    <Route
                                        path="insights"
                                        element={
                                            <V2PlaceholderPage
                                                title="Profile Insights"
                                                subtitle="Understand how others perceive your profile."
                                            />
                                        }
                                    />
                                    <Route
                                        path="analytics"
                                        element={
                                            <V2PlaceholderPage
                                                title="Advanced Analytics"
                                                subtitle="Deep dive into your matching metrics."
                                            />
                                        }
                                    />
                                    <Route path="blocked" element={<BlockedUsersPage />} />
                                    <Route path="billing" element={<SubscriptionCreditsPage />} />
                                    <Route path="billing/manage" element={<ManageSubscriptionPage />} />
                                    <Route path="billing/history" element={<BillingHistoryPage />} />
                                    <Route path="billing/credits/history" element={<CreditHistoryPage />} />
                                </Route>

                                {/* ONBOARDING ROUTES
                                Nested inside OnboardingGuard so completed users are automatically redirected to /profile-live */}
                                <Route element={<OnboardingGuard />}>
                                    <Route path="/onboarding/kyc" element={<KycPage />} />
                                    <Route path="/onboarding/profile" element={<PersonaPage />} />
                                    <Route path="/onboarding/lifestyle" element={<LifestylePage />} />
                                    <Route path="/onboarding/preferences" element={<PreferencesPage />} />
                                    <Route path="/onboarding/bio" element={<GenerateBioPage />} />
                                </Route>
                            </Route>
                        </Route>

                        {/* Catch-all */}
                        <Route path="*" element={<div>404 - Page Not Found</div>} />
                    </Route>
                </Route>
            </Routes>
        </BrowserRouter>
    );
};

import type React from 'react';

export interface AdminUser {
    id: string;
    email: string;
    fullName: string;
    role: string;
    status: string;
    permissions: string[];
    isAvailableForSupport?: boolean;
    profilePhotoUrl?: string | null;
    lastLoginAt?: string;
}

export interface SyncAdminAccountProfilePayload {
    fullName?: string;
    profilePhotoUrl?: string | null;
    isAvailableForSupport?: boolean;
}

export interface AdminAuthState {
    accessToken: string | null;
    admin: AdminUser | null;
    isAuthenticated: boolean;
    isInitializing: boolean;
}

export interface AdminAuthLayoutProps {
    children: React.ReactNode;
}

export type AdminForgotPasswordStep = 'EMAIL' | 'OTP' | 'PASSWORD';

export interface AdminLoginPayload {
    email: string;
    password: string;
}

export interface AdminForgotPasswordPayload {
    email: string;
}

export interface AdminVerifyResetOtpPayload {
    email: string;
    otp: string;
}

export interface AdminResetPasswordPayload {
    email: string;
    otp: string;
    newPassword: string;
}

export interface AdminAuthSessionData {
    accessToken: string;
    admin: AdminUser;
}

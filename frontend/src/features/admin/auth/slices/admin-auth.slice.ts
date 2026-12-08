import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AdminAuthState, AdminUser, SyncAdminAccountProfilePayload } from '../types';

const initialState: AdminAuthState = {
    accessToken: null,
    admin: null,
    isAuthenticated: false,
    isInitializing: true,
};

const adminAuthSlice = createSlice({
    name: 'adminAuth',
    initialState,
    reducers: {
        setAdminCredentials: (state, action: PayloadAction<{ accessToken: string; admin: AdminUser }>) => {
            state.accessToken = action.payload.accessToken;
            state.admin = action.payload.admin;
            state.isAuthenticated = true;
            state.isInitializing = false;
        },

        adminLogout: (state) => {
            state.accessToken = null;
            state.admin = null;
            state.isAuthenticated = false;
            state.isInitializing = false;
        },
        setAdminInitialized: (state) => {
            state.isInitializing = false;
        },
        syncAdminAccountProfile: (state, action: PayloadAction<SyncAdminAccountProfilePayload>) => {
            if (!state.admin) return;
            if (action.payload.fullName !== undefined) {
                state.admin.fullName = action.payload.fullName;
            }
            if (action.payload.profilePhotoUrl !== undefined) {
                state.admin.profilePhotoUrl = action.payload.profilePhotoUrl;
            }
            if (action.payload.isAvailableForSupport !== undefined) {
                state.admin.isAvailableForSupport = action.payload.isAvailableForSupport;
            }
        },
    },
});

export const { setAdminCredentials, adminLogout, setAdminInitialized, syncAdminAccountProfile } =
    adminAuthSlice.actions;
export default adminAuthSlice.reducer;

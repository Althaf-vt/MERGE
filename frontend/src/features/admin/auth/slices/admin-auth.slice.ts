import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { AdminAuthState, AdminUser } from "../types";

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
        setAdminCredentials: (
            state,
            action: PayloadAction<{accessToken: string; admin: AdminUser}>
        ) => {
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
    },
});

export const {setAdminCredentials, adminLogout, setAdminInitialized } = adminAuthSlice.actions;
export default adminAuthSlice.reducer
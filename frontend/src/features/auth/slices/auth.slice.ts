import type { PayloadAction } from '@reduxjs/toolkit';
import { createSlice } from '@reduxjs/toolkit';
import type {
    AuthState,
    AuthUser,
    RegistrationStep,
    SetCredentialsPayload,
} from '../types';

// Initial state of the registration flow
const initialState: AuthState = {
    currentStep: 'REGISTER',
    registeredEmail: null,

    // Default unauthenticated session values
    accessToken: null,
    user: null,
    isAuthenticated: false,
    isInitializing: true,
};

const authSlice = createSlice({
    name: 'auth',
    initialState,
    reducers: {
        setRegistrationStep: (state, action: PayloadAction<RegistrationStep>) => {
            state.currentStep = action.payload;
        },

        setRegisteredEmail: (state, action: PayloadAction<string>) => {
            state.registeredEmail = action.payload;
        },

        resetRegistration: (state) => {
            state.currentStep = 'REGISTER';
            state.registeredEmail = null;
        },

        setCredentials: (state, action: PayloadAction<SetCredentialsPayload>) => {
            state.accessToken = action.payload.accessToken;
            state.isAuthenticated = true;
            if (action.payload.user) {
                state.user = action.payload.user;
            }
            state.isInitializing = false;
        },

        setInitialized: (state) => {
            state.isInitializing = false;
        },

        updateUser: (state, action: PayloadAction<AuthUser>) => {
            state.user = action.payload;
        },

        logout: (state) => {
            state.accessToken = null;
            state.user = null;
            state.isAuthenticated = false;
            state.currentStep = 'REGISTER';
            state.registeredEmail = null;
            state.isInitializing = false;
        },
    },
});

export const {
    setRegistrationStep,
    setRegisteredEmail,
    resetRegistration,
    setCredentials,
    setInitialized,
    updateUser,
    logout,
} = authSlice.actions;

export default authSlice.reducer;
import { configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';
import { rootApi } from '../shared/api/base-api';
import { adminRootApi } from '../features/admin/auth/api/admin-base-api';

// Client State (Redux Slices)
import authReducer from '../features/auth/slices/auth.slice';
import adminAuthReducer from '../features/admin/auth/slices/admin-auth.slice';
import publicSettingsReducer from '../shared/slices/public-settings.slice';
import kycReducer from '../features/onboarding/slices/kyc.slice';
import discoveryReducer from '../features/discovery/slices/discovery.slice';
import { KycEscalationApi } from '../features/admin/kyc-escalation/api/kyc-escalation.api';
import { discoveryApi } from '../features/discovery/api/discovery.api';
import { connectionsApi } from '../shared/api/connections.api';
import { scenePartnerApi } from '../features/scene-partner/api/scene-partner.api';
import { billingApi } from '../features/billing';

export const store = configureStore({
    reducer: {
        // 1. Client State (Redux Slices)
        auth: authReducer,
        adminAuth: adminAuthReducer,
        publicSettings: publicSettingsReducer,
        kyc: kycReducer,
        discovery: discoveryReducer,

        // 2. Server State (Unified RTK Query Caches)
        [rootApi.reducerPath]: rootApi.reducer,
        [adminRootApi.reducerPath]: adminRootApi.reducer,
        [KycEscalationApi.reducerPath]: KycEscalationApi.reducer,
        [discoveryApi.reducerPath]: discoveryApi.reducer,
        [connectionsApi.reducerPath]: connectionsApi.reducer,
        [scenePartnerApi.reducerPath]: scenePartnerApi.reducer,
        [billingApi.reducerPath]: billingApi.reducer,
    },

    // 3. Middleware
    middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware().concat(
            rootApi.middleware,
            adminRootApi.middleware,
            KycEscalationApi.middleware,
            discoveryApi.middleware,
            connectionsApi.middleware,
            scenePartnerApi.middleware,
            billingApi.middleware,
        ),
});

setupListeners(store.dispatch);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

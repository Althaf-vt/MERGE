import { useEffect, useRef, useState } from 'react';
import { useStore } from 'react-redux';
import { Outlet } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import type { RootState } from '../../../app/store';
import { refreshAuthSession } from '../../../shared/api/base-api';
import { publicSettingsApi } from '../../../shared/api/public-settings.api';
import { setInitialized } from '../slices/auth.slice';

const selectPublicSettings = publicSettingsApi.endpoints.getPublicSettings.select();

export const PersistLogin = () => {
    const dispatch = useAppDispatch();
    const store = useStore<RootState>();
    const auth = useAppSelector((state) => state.auth);
    const maintenanceDetected = useAppSelector((state) => state.publicSettings.maintenanceDetected);
    const settingsAvailableAt = useAppSelector((state) => {
        const settings = selectPublicSettings(state);
        return settings.data?.maintenanceMode === false ? settings.fulfilledTimeStamp : undefined;
    });
    const isRestoring = useRef(false);
    const wasInterrupted = useRef(false);
    const lastAttemptedAt = useRef<number | undefined>(undefined);
    const [sessionRecoveryFailed, setSessionRecoveryFailed] = useState(false);

    useEffect(() => {
        if (isRestoring.current || !auth.isInitializing || maintenanceDetected) return;
        if (sessionRecoveryFailed && (!settingsAvailableAt || settingsAvailableAt === lastAttemptedAt.current)) return;

        if (auth.accessToken || auth.isAuthenticated) {
            dispatch(setInitialized());
            return;
        }

        const restoreSession = async () => {
            isRestoring.current = true;
            lastAttemptedAt.current = settingsAvailableAt;
            const outcome = await refreshAuthSession(dispatch, store.getState);
            isRestoring.current = false;
            if (outcome === 'maintenance') {
                wasInterrupted.current = true;
            } else if (outcome === 'transient-error' && wasInterrupted.current) {
                setSessionRecoveryFailed(true);
            } else {
                dispatch(setInitialized());
            }
        };

        restoreSession();
    }, [auth, maintenanceDetected, settingsAvailableAt, sessionRecoveryFailed, dispatch, store]);

    return <Outlet context={auth.isInitializing && sessionRecoveryFailed} />;
};

import { useEffect, useRef } from 'react';
import { useAppSelector } from '../../../app/hooks';
import { useUpdateTimezoneMutation } from '../../profile/api/profile.api';

const DEFAULT_FALLBACK_TIMEZONE = 'UTC';

export const useTimezoneSync = (): void => {
    const { isAuthenticated, isInitializing } = useAppSelector((state) => state.auth);
    const [updateTimezone] = useUpdateTimezoneMutation();
    const lastSyncedTimezoneRef = useRef<string | null>(null);

    useEffect(() => {
        if (!isAuthenticated) {
            lastSyncedTimezoneRef.current = null;
            return;
        }

        if (isInitializing) {
            return;
        }

        let resolvedTimezone: string;
        try {
            resolvedTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || DEFAULT_FALLBACK_TIMEZONE;
        } catch {
            resolvedTimezone = DEFAULT_FALLBACK_TIMEZONE;
        }

        if (lastSyncedTimezoneRef.current === resolvedTimezone) {
            return;
        }

        lastSyncedTimezoneRef.current = resolvedTimezone;
        void updateTimezone({ timezone: resolvedTimezone })
            .unwrap()
            .catch(() => {
                // Reset on failure so subsequent auth/session updates can retry
                lastSyncedTimezoneRef.current = null;
            });
    }, [isAuthenticated, isInitializing, updateTimezone]);
};

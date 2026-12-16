import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { PublicSettingsSliceState } from '../types/public-settings.types';

const initialState: PublicSettingsSliceState = {
    maintenanceDetected: false,
    maintenanceRevision: 0,
    maintenanceMessageOverride: null,
};

const publicSettingsSlice = createSlice({
    name: 'publicSettings',
    initialState,
    reducers: {
        setRuntimeMaintenanceActive: (state, action: PayloadAction<string | null | undefined>) => {
            state.maintenanceDetected = true;
            state.maintenanceRevision += 1;
            state.maintenanceMessageOverride = action.payload?.trim() || null;
        },
        clearRuntimeMaintenance: (state) => {
            state.maintenanceDetected = false;
            state.maintenanceMessageOverride = null;
        },
    },
});

export const { setRuntimeMaintenanceActive, clearRuntimeMaintenance } = publicSettingsSlice.actions;

export default publicSettingsSlice.reducer;

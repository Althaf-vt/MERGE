import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { logout } from '../../auth/slices/auth.slice';
import { DEFAULT_DISCOVERY_QUERY } from '../constants/discovery.constants';
import type { DiscoveryFilters } from '../types/discovery.types';

export interface DiscoveryFeedState {
    page: number;
    currentIndex: number;
    hasMorePages: boolean;
    hasAppliedCustomFilters: boolean;
    filters: DiscoveryFilters;
}

const initialState: DiscoveryFeedState = {
    page: DEFAULT_DISCOVERY_QUERY.page,
    currentIndex: 0,
    hasMorePages: true,
    hasAppliedCustomFilters: false,
    filters: {
        isGlobal: DEFAULT_DISCOVERY_QUERY.isGlobal,
        radiusKm: DEFAULT_DISCOVERY_QUERY.radiusKm,
        hasPhotosOnly: false,
    },
};

const discoverySlice = createSlice({
    name: 'discovery',
    initialState,
    reducers: {
        advanceDiscoveryFeed: (state) => {
            state.currentIndex += 1;
        },
        goToPreviousDiscoveryCard: (state) => {
            if (state.currentIndex > 0) {
                state.currentIndex -= 1;
            }
        },
        setDiscoveryIndex: (state, action: PayloadAction<number>) => {
            state.currentIndex = Math.max(0, action.payload);
        },
        incrementDiscoveryPage: (state) => {
            state.page += 1;
        },
        setDiscoveryHasMorePages: (state, action: PayloadAction<boolean>) => {
            state.hasMorePages = action.payload;
        },
        setDiscoveryGlobalFilter: (state, action: PayloadAction<boolean>) => {
            if (state.filters.isGlobal !== action.payload) {
                state.filters = {
                    ...state.filters,
                    isGlobal: action.payload,
                };
                state.hasAppliedCustomFilters = true;
                state.page = DEFAULT_DISCOVERY_QUERY.page;
                state.currentIndex = 0;
                state.hasMorePages = true;
            }
        },
        setDiscoveryFilters: (state, action: PayloadAction<DiscoveryFilters>) => {
            state.filters = action.payload;
            state.hasAppliedCustomFilters = true;
            state.page = DEFAULT_DISCOVERY_QUERY.page;
            state.currentIndex = 0;
            state.hasMorePages = true;
        },
        resetDiscoveryFilters: (state, action: PayloadAction<DiscoveryFilters | undefined>) => {
            state.filters = action.payload ?? initialState.filters;
            state.hasAppliedCustomFilters = false;
            state.page = DEFAULT_DISCOVERY_QUERY.page;
            state.currentIndex = 0;
            state.hasMorePages = true;
        },
        resetDiscoveryFeed: (state) => {
            state.page = DEFAULT_DISCOVERY_QUERY.page;
            state.currentIndex = 0;
            state.hasMorePages = true;
        },
    },
    extraReducers: (builder) => {
        builder.addCase(logout, () => initialState);
    },
});

export const {
    advanceDiscoveryFeed,
    goToPreviousDiscoveryCard,
    setDiscoveryIndex,
    incrementDiscoveryPage,
    setDiscoveryHasMorePages,
    setDiscoveryGlobalFilter,
    setDiscoveryFilters,
    resetDiscoveryFilters,
    resetDiscoveryFeed,
} = discoverySlice.actions;

export default discoverySlice.reducer;

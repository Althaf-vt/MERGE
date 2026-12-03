import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { logout } from '../../auth/slices/auth.slice';
import { DEFAULT_DISCOVERY_QUERY } from '../constants/discovery.constants';

export interface DiscoveryFeedState {
    page: number;
    currentIndex: number;
    hasMorePages: boolean;
    isGlobal: boolean;
}

const initialState: DiscoveryFeedState = {
    page: DEFAULT_DISCOVERY_QUERY.page,
    currentIndex: 0,
    hasMorePages: true,
    isGlobal: DEFAULT_DISCOVERY_QUERY.isGlobal,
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
            if (state.isGlobal !== action.payload) {
                state.isGlobal = action.payload;
                state.page = DEFAULT_DISCOVERY_QUERY.page;
                state.currentIndex = 0;
                state.hasMorePages = true;
            }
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
    resetDiscoveryFeed,
} = discoverySlice.actions;

export default discoverySlice.reducer;

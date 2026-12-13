import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  operations: [],
  isSyncing: false,
  lastSyncedAt: null,
  drawerOpen: false,
};

const syncSlice = createSlice({
  name: 'sync',
  initialState,
  reducers: {
    setSyncOperations(state, action) {
      state.operations = Array.isArray(action.payload) ? action.payload : [];
    },
    setSyncRunning(state, action) {
      state.isSyncing = Boolean(action.payload);
    },
    setSyncLastAt(state, action) {
      state.lastSyncedAt = action.payload || new Date().toISOString();
    },
    setSyncDrawerOpen(state, action) {
      state.drawerOpen = Boolean(action.payload);
    },
    resetSyncState(state) {
      state.operations = [];
      state.isSyncing = false;
      state.lastSyncedAt = null;
      state.drawerOpen = false;
    },
  },
});

export const {
  setSyncOperations,
  setSyncRunning,
  setSyncLastAt,
  setSyncDrawerOpen,
  resetSyncState,
} = syncSlice.actions;

export default syncSlice.reducer;

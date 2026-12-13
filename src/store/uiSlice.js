import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  theme: 'light', // 'light' | 'dark' | 'system'
  reducedMotion: 'system', // 'system' | 'reduce' | 'no-preference'
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setThemePreference(state, action) {
      state.theme = action.payload || 'light';
    },
    setReducedMotionPreference(state, action) {
      state.reducedMotion = action.payload || 'system';
    },
    hydrateAppearancePreferences(state, action) {
      if (action.payload?.theme) {
        state.theme = action.payload.theme;
      }
      if (action.payload?.reducedMotion) {
        state.reducedMotion = action.payload.reducedMotion;
      }
    },
  },
});

export const {
  setThemePreference,
  setReducedMotionPreference,
  hydrateAppearancePreferences,
} = uiSlice.actions;

export default uiSlice.reducer;

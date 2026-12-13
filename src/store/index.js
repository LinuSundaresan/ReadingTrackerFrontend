import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice.js';
import syncReducer from './syncSlice.js';
import uiReducer from './uiSlice.js';

export function createAppStore() {
  return configureStore({
    reducer: {
      auth: authReducer,
      ui: uiReducer,
      sync: syncReducer,
    },
  });
}

export const store = createAppStore();

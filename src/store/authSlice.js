import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  status: 'initializing', // 'initializing' | 'authenticated' | 'unauthenticated'
  mailNotice: null, // { blocked: boolean, code: string, message: string } | null
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setAuthAuthenticated(state) {
      state.status = 'authenticated';
    },
    setAuthUnauthenticated(state) {
      state.status = 'unauthenticated';
    },
    setMailNotice(state, action) {
      state.mailNotice = action.payload ?? null;
    },
    clearMailNotice(state) {
      state.mailNotice = null;
    },
  },
});

export const {
  setAuthAuthenticated,
  setAuthUnauthenticated,
  setMailNotice,
  clearMailNotice,
} = authSlice.actions;

export default authSlice.reducer;

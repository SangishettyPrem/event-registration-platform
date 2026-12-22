import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { User } from "../types/auth.types";

interface AuthState {
  accessToken: string | null;
  user: User | null;
  isInitialized: boolean;
}

const initialState: AuthState = {
  accessToken: null,
  user: null,
  isInitialized: false,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials: (
      state,
      action: PayloadAction<{ accessToken: string; user?: User | null }>,
    ) => {
      state.accessToken = action.payload.accessToken;
      if (action.payload.user != undefined) {
        state.user = action.payload.user;
      }
      state.isInitialized = true;
    },
    setUser: (state, action: PayloadAction<User>) => {
      state.user = action.payload;
    },
    logout: (state) => {
      state.accessToken = null;
      state.user = null;
      state.isInitialized = true;
    },
    setInitialized: (state, action: PayloadAction<boolean>) => {
      state.isInitialized = action.payload;
    },
  },
});

export const { setCredentials, setUser, logout, setInitialized } =
  authSlice.actions;
export default authSlice.reducer;

import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../../api/axios";

/**
 * TASK 5.2 - The four thunks. The component never touches axios.
 *
 * Notice what is NOT in this file: the token. It lives only in the cookie.
 */

export const registerUser = createAsyncThunk(
  "auth/register",
  async (body, { rejectWithValue }) => {
    try {
      const { data } = await api.post("/auth/register", body);
      return data.user;
    } catch (err) {
      return rejectWithValue(err.response?.data?.msg ?? "Registration failed");
    }
  });
export const loginUser=createAsyncThunk("auth/login",async(body,{rejectWithValue})=>{
   try {
      const { data } = await api.post("/auth/login", body);
      return data.user;
    } catch (err) {
      return rejectWithValue(err.response?.data?.msg ?? "Login Failed");
    }
});

export const fetchMe=createAsyncThunk("auth/me",async(_, {rejectWithValue})=>{
   try {
      const { data } = await api.get("/auth/me");
      return data.user;
    } catch (err) {
      return rejectWithValue(null);
    }
});

export const logoutUser=createAsyncThunk("auth/logout",async()=>{
  await api.post("/auth/logout");
  return true;
});


// TODO (Task 5.2): loginUser  -> POST /auth/login, return data.user
// TODO (Task 5.2): fetchMe    -> GET  /auth/me,    rejectWithValue(null) on failure
// TODO (Task 5.2): logoutUser -> POST /auth/logout, return true

const initialState = {
  user: null,
  isAuthenticated: false,
  loading: false,
  error: null,
  booted: false, // has /me answered yet? stops the login page flashing
};

/**
 * TASK 5.3 - Write the builder chain with addCase ONLY (no addMatcher),
 * so every action maps to one visible reducer.
 *
 *   registerUser / loginUser : pending -> loading true, error null
 *                              fulfilled -> user, isAuthenticated true, loading false
 *                              rejected  -> error = action.payload, loading false
 *   fetchMe.fulfilled  -> user, isAuthenticated true, booted true
 *   fetchMe.rejected   -> user null, isAuthenticated false, booted true
 *   logoutUser.fulfilled -> user null, isAuthenticated false
 */
const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    forceLogout: (state) => {
      state.user = null;
      state.isAuthenticated = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
        state.isAuthenticated = true;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(loginUser.pending,(state)=>{
        state.loading =true;
        state.err=null;
      })
      .addCase(loginUser.fulfilled,(state,action)=>{
        state.loading=false;
        state.user=action.payload;
        state.isAuthenticated=true;
      })
      .addCase(loginUser.rejected,(state,action)=>{
        state.user=null;
    state.error=action.payload;
      })
      .addCase(fetchMe.fulfilled,(state,action)=>{
        state.user=action.payload;
        state.isAuthenticated=true;
        state.booted=true;
      })
      .addCase(fetchMe.rejected,(state)=>{
        state.user=null;
        state.isAuthenticated=false;
        state.booted=true;
      })
      .addCase(logoutUser.fulfilled,(state)=>{
        state.user=null;
        state.isAuthenticated=false;
      });

    // TODO (Task 5.3): add the cases for loginUser, fetchMe and logoutUser
  },
});

export const { clearError, forceLogout } = authSlice.actions;
export default authSlice.reducer;

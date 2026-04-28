import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import assetService from './assetService'
import { extractErrorMessage } from '../../utils'

const initialState = {
  assets: [],
  asset: null,
  isLoading: false,
}

export const getAssets = createAsyncThunk(
  'assets/getAll',
  async (params = {}, thunkAPI) => {
    try {
      const token = thunkAPI.getState().auth.user.token
      return await assetService.getAssets(params, token)
    } catch (error) {
      return thunkAPI.rejectWithValue(extractErrorMessage(error))
    }
  }
)

export const getAsset = createAsyncThunk(
  'assets/get',
  async (assetId, thunkAPI) => {
    try {
      const token = thunkAPI.getState().auth.user.token
      return await assetService.getAsset(assetId, token)
    } catch (error) {
      return thunkAPI.rejectWithValue(extractErrorMessage(error))
    }
  }
)

const assetSlice = createSlice({
  name: 'assets',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(getAssets.pending, (state) => {
        state.isLoading = true
      })
      .addCase(getAssets.fulfilled, (state, action) => {
        state.isLoading = false
        state.assets = action.payload
      })
      .addCase(getAssets.rejected, (state) => {
        state.isLoading = false
      })
      .addCase(getAsset.fulfilled, (state, action) => {
        state.asset = action.payload
      })
  },
})

export default assetSlice.reducer

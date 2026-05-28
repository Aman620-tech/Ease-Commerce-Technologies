import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { ordersAPI } from '../../api/client';

export const submitBulkOrders = createAsyncThunk(
  'bulk/submit',
  async (orders, { rejectWithValue }) => {
    try {
      const { data } = await ordersAPI.bulkCreate(orders);
      return data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.error);
    }
  },
);

export const pollBatchStatus = createAsyncThunk(
  'bulk/pollStatus',
  async (batchId, { rejectWithValue }) => {
    try {
      const { data } = await ordersAPI.getBatchStatus(batchId);
      return data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.error);
    }
  },
);

const bulkSlice = createSlice({
  name: 'bulk',
  initialState: {
    activeBatch: null,
    batchHistory: [],
    submitting: false,
    polling: false,
    error: null,
  },
  reducers: {
    clearActiveBatch: (state) => { state.activeBatch = null; },
    clearError: (state) => { state.error = null; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(submitBulkOrders.pending, (state) => {
        state.submitting = true;
        state.error = null;
        state.activeBatch = null;
      })
      .addCase(submitBulkOrders.fulfilled, (state, action) => {
        state.submitting = false;
        state.activeBatch = action.payload;
      })
      .addCase(submitBulkOrders.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload?.message;
      });

    builder
      .addCase(pollBatchStatus.pending, (state) => { state.polling = true; })
      .addCase(pollBatchStatus.fulfilled, (state, action) => {
        state.polling = false;
        state.activeBatch = action.payload;
        // Move to history once terminal
        if (['COMPLETED', 'PARTIAL', 'FAILED'].includes(action.payload.status)) {
          const exists = state.batchHistory.find((b) => b.batch_id === action.payload.batch_id);
          if (!exists) state.batchHistory.unshift(action.payload);
        }
      })
      .addCase(pollBatchStatus.rejected, (state) => { state.polling = false; });
  },
});

export const { clearActiveBatch, clearError: clearBulkError } = bulkSlice.actions;

export const selectActiveBatch = (state) => state.bulk.activeBatch;
export const selectBulkSubmitting = (state) => state.bulk.submitting;
export const selectBulkPolling = (state) => state.bulk.polling;
export const selectBulkError = (state) => state.bulk.error;

export default bulkSlice.reducer;

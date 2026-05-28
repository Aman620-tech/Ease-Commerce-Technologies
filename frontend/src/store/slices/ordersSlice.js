import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { ordersAPI } from '../../api/client';


export const fetchOrders = createAsyncThunk(
  'orders/fetchAll',
  async (params, { rejectWithValue }) => {
    try {
      const { data } = await ordersAPI.list(params);
      return data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.error);
    }
  },
);

export const fetchOrder = createAsyncThunk(
  'orders/fetchOne',
  async (orderId, { rejectWithValue }) => {
    try {
      const { data } = await ordersAPI.get(orderId);
      return data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.error);
    }
  },
);

export const createOrder = createAsyncThunk(
  'orders/create',
  async (orderData, { rejectWithValue }) => {
    try {
      const { data } = await ordersAPI.create(orderData);
      return data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.error);
    }
  },
);

export const trackOrder = createAsyncThunk(
  'orders/track',
  async (orderId, { rejectWithValue }) => {
    try {
      const { data } = await ordersAPI.track(orderId);
      return { orderId, tracking: data.data };
    } catch (err) {
      return rejectWithValue(err.response?.data?.error);
    }
  },
);

export const cancelOrder = createAsyncThunk(
  'orders/cancel',
  async ({ orderId, reason }, { rejectWithValue }) => {
    try {
      const { data } = await ordersAPI.cancel(orderId, reason);
      return data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.error);
    }
  },
);


const initialState = {
  items: [],
  selectedOrder: null,
  trackingData: {},       // keyed by orderId
  pagination: { total: 0, page: 1, limit: 20, total_pages: 1 },
  filters: {
    status: '',
    courier_partner: '',
    search: '',
    sort_by: 'created_at',
    sort_dir: 'DESC',
  },
  loading: false,
  submitting: false,
  error: null,
};

const ordersSlice = createSlice({
  name: 'orders',
  initialState,
  reducers: {
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearFilters: (state) => {
      state.filters = initialState.filters;
    },
    clearSelectedOrder: (state) => {
      state.selectedOrder = null;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // Fetch all
    builder
      .addCase(fetchOrders.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchOrders.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.data;
        state.pagination = action.payload.meta;
      })
      .addCase(fetchOrders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message;
      });

    // Fetch one
    builder
      .addCase(fetchOrder.pending, (state) => { state.loading = true; })
      .addCase(fetchOrder.fulfilled, (state, action) => {
        state.loading = false;
        state.selectedOrder = action.payload;
      })
      .addCase(fetchOrder.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message;
      });

    // Create
    builder
      .addCase(createOrder.pending, (state) => { state.submitting = true; state.error = null; })
      .addCase(createOrder.fulfilled, (state, action) => {
        state.submitting = false;
        state.items.unshift(action.payload);
      })
      .addCase(createOrder.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload?.message;
      });

    // Track
    builder
      .addCase(trackOrder.fulfilled, (state, action) => {
        state.trackingData[action.payload.orderId] = action.payload.tracking;
      });

    // Cancel
    builder
      .addCase(cancelOrder.pending, (state) => { state.submitting = true; })
      .addCase(cancelOrder.fulfilled, (state, action) => {
        state.submitting = false;
        const idx = state.items.findIndex((o) => o.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
        if (state.selectedOrder?.id === action.payload.id) {
          state.selectedOrder = action.payload;
        }
      })
      .addCase(cancelOrder.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload?.message;
      });
  },
});

export const { setFilters, clearFilters, clearSelectedOrder, clearError } = ordersSlice.actions;

// Selectors
export const selectOrders = (state) => state.orders.items;
export const selectSelectedOrder = (state) => state.orders.selectedOrder;
export const selectOrdersPagination = (state) => state.orders.pagination;
export const selectOrdersLoading = (state) => state.orders.loading;
export const selectOrdersSubmitting = (state) => state.orders.submitting;
export const selectOrdersFilters = (state) => state.orders.filters;
export const selectTrackingData = (orderId) => (state) => state.orders.trackingData[orderId];

export default ordersSlice.reducer;

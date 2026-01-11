import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { dashboardAPI } from '../../services/api';

// Async actions
export const fetchDashboardStats = createAsyncThunk(
  'dashboard/fetchStats',
  async (_, { rejectWithValue }) => {
    try {
      const response = await dashboardAPI.getStats();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'خطأ في جلب الإحصائيات');
    }
  }
);

export const fetchDashboardCharts = createAsyncThunk(
  'dashboard/fetchCharts',
  async (_, { rejectWithValue }) => {
    try {
      const response = await dashboardAPI.getCharts();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'خطأ في جلب بيانات الرسوم');
    }
  }
);

export const fetchTopDrivers = createAsyncThunk(
  'dashboard/fetchTopDrivers',
  async (limit = 5, { rejectWithValue }) => {
    try {
      const response = await dashboardAPI.getTopDrivers(limit);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'خطأ في جلب أفضل السائقين');
    }
  }
);

export const fetchPendingPayments = createAsyncThunk(
  'dashboard/fetchPendingPayments',
  async (limit = 5, { rejectWithValue }) => {
    try {
      const response = await dashboardAPI.getPendingPayments(limit);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'خطأ في جلب المدفوعات المعلقة');
    }
  }
);

export const fetchDashboardAlerts = createAsyncThunk(
  'dashboard/fetchAlerts',
  async (_, { rejectWithValue }) => {
    try {
      const response = await dashboardAPI.getAlerts();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'خطأ في جلب التنبيهات');
    }
  }
);

// جلب كل بيانات Dashboard دفعة واحدة
export const fetchAllDashboardData = createAsyncThunk(
  'dashboard/fetchAll',
  async (_, { dispatch }) => {
    // تنفيذ جميع الطلبات بالتوازي
    await Promise.all([
      dispatch(fetchDashboardStats()),
      dispatch(fetchDashboardCharts()),
      dispatch(fetchTopDrivers()),
      dispatch(fetchPendingPayments()),
      dispatch(fetchDashboardAlerts()),
    ]);
  }
);

const initialState = {
  stats: null,
  charts: null,
  topDrivers: [],
  pendingPayments: [],
  alerts: null,
  loading: false,
  chartsLoading: false,
  error: null,
  lastFetched: null,
};

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState,
  reducers: {
    clearDashboardData: (state) => {
      state.stats = null;
      state.charts = null;
      state.topDrivers = [];
      state.pendingPayments = [];
      state.alerts = null;
      state.lastFetched = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Stats
      .addCase(fetchDashboardStats.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDashboardStats.fulfilled, (state, action) => {
        state.loading = false;
        state.stats = action.payload;
        state.lastFetched = Date.now();
      })
      .addCase(fetchDashboardStats.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Fetch Charts
      .addCase(fetchDashboardCharts.pending, (state) => {
        state.chartsLoading = true;
      })
      .addCase(fetchDashboardCharts.fulfilled, (state, action) => {
        state.chartsLoading = false;
        state.charts = action.payload;
      })
      .addCase(fetchDashboardCharts.rejected, (state, action) => {
        state.chartsLoading = false;
      })
      
      // Fetch Top Drivers
      .addCase(fetchTopDrivers.fulfilled, (state, action) => {
        state.topDrivers = action.payload;
      })
      
      // Fetch Pending Payments
      .addCase(fetchPendingPayments.fulfilled, (state, action) => {
        state.pendingPayments = action.payload;
      })
      
      // Fetch Alerts
      .addCase(fetchDashboardAlerts.fulfilled, (state, action) => {
        state.alerts = action.payload;
      })
      
      // Fetch All
      .addCase(fetchAllDashboardData.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchAllDashboardData.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(fetchAllDashboardData.rejected, (state) => {
        state.loading = false;
      });
  },
});

export const { clearDashboardData } = dashboardSlice.actions;
export default dashboardSlice.reducer;

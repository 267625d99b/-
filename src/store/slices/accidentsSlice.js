import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

// ==================== Async Thunks ====================

// جلب الحوادث
export const fetchAccidents = createAsyncThunk(
  'accidents/fetchAccidents',
  async (filters = {}, { rejectWithValue }) => {
    try {
      const params = new URLSearchParams(filters).toString();
      const response = await api.get(`/accidents${params ? `?${params}` : ''}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'فشل في جلب الحوادث');
    }
  }
);

// جلب حادث واحد
export const fetchAccidentById = createAsyncThunk(
  'accidents/fetchAccidentById',
  async (id, { rejectWithValue }) => {
    try {
      const response = await api.get(`/accidents/${id}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'فشل في جلب الحادث');
    }
  }
);

// إضافة حادث
export const createAccident = createAsyncThunk(
  'accidents/createAccident',
  async (data, { rejectWithValue }) => {
    try {
      const response = await api.post('/accidents', data);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'فشل في إضافة الحادث');
    }
  }
);

// تحديث حادث
export const updateAccident = createAsyncThunk(
  'accidents/updateAccident',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      const response = await api.put(`/accidents/${id}`, data);
      return { id, ...response.data };
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'فشل في تحديث الحادث');
    }
  }
);

// حذف حادث
export const deleteAccident = createAsyncThunk(
  'accidents/deleteAccident',
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/accidents/${id}`);
      return id;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'فشل في حذف الحادث');
    }
  }
);

// جلب المخالفات
export const fetchViolations = createAsyncThunk(
  'accidents/fetchViolations',
  async (filters = {}, { rejectWithValue }) => {
    try {
      const params = new URLSearchParams(filters).toString();
      const response = await api.get(`/violations${params ? `?${params}` : ''}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'فشل في جلب المخالفات');
    }
  }
);

// إضافة مخالفة
export const createViolation = createAsyncThunk(
  'accidents/createViolation',
  async (data, { rejectWithValue }) => {
    try {
      const response = await api.post('/violations', data);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'فشل في إضافة المخالفة');
    }
  }
);

// تحديث مخالفة
export const updateViolation = createAsyncThunk(
  'accidents/updateViolation',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      const response = await api.put(`/violations/${id}`, data);
      return { id, ...response.data };
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'فشل في تحديث المخالفة');
    }
  }
);

// حذف مخالفة
export const deleteViolation = createAsyncThunk(
  'accidents/deleteViolation',
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/violations/${id}`);
      return id;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'فشل في حذف المخالفة');
    }
  }
);

// دفع مخالفة
export const payViolation = createAsyncThunk(
  'accidents/payViolation',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      const response = await api.post(`/violations/${id}/pay`, data);
      return { id, ...response.data };
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'فشل في تسجيل الدفع');
    }
  }
);

// جلب الإحصائيات
export const fetchAccidentsStats = createAsyncThunk(
  'accidents/fetchStats',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('/accidents-stats');
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'فشل في جلب الإحصائيات');
    }
  }
);

// جلب سجل السائق
export const fetchDriverRecord = createAsyncThunk(
  'accidents/fetchDriverRecord',
  async (driverId, { rejectWithValue }) => {
    try {
      const response = await api.get(`/driver-record/${driverId}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'فشل في جلب سجل السائق');
    }
  }
);

// إضافة مطالبة تأمينية
export const createInsuranceClaim = createAsyncThunk(
  'accidents/createInsuranceClaim',
  async (data, { rejectWithValue }) => {
    try {
      const response = await api.post('/insurance-claims', data);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'فشل في إضافة المطالبة');
    }
  }
);

// تحديث مطالبة تأمينية
export const updateInsuranceClaim = createAsyncThunk(
  'accidents/updateInsuranceClaim',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      const response = await api.put(`/insurance-claims/${id}`, data);
      return { id, ...response.data };
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'فشل في تحديث المطالبة');
    }
  }
);

// ==================== Slice ====================

const accidentsSlice = createSlice({
  name: 'accidents',
  initialState: {
    accidents: [],
    violations: [],
    currentAccident: null,
    driverRecord: null,
    stats: null,
    loading: false,
    error: null,
    filters: {
      status: 'all',
      severity: 'all',
      paymentStatus: 'all',
    },
  },
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearCurrentAccident: (state) => {
      state.currentAccident = null;
    },
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    resetFilters: (state) => {
      state.filters = {
        status: 'all',
        severity: 'all',
        paymentStatus: 'all',
      };
    },
  },
  extraReducers: (builder) => {
    builder
      // جلب الحوادث
      .addCase(fetchAccidents.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAccidents.fulfilled, (state, action) => {
        state.loading = false;
        state.accidents = action.payload;
      })
      .addCase(fetchAccidents.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // جلب حادث واحد
      .addCase(fetchAccidentById.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchAccidentById.fulfilled, (state, action) => {
        state.loading = false;
        state.currentAccident = action.payload;
      })
      .addCase(fetchAccidentById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // إضافة حادث
      .addCase(createAccident.fulfilled, (state, action) => {
        state.accidents.unshift(action.payload);
      })
      
      // تحديث حادث
      .addCase(updateAccident.fulfilled, (state, action) => {
        const index = state.accidents.findIndex(a => a.id === action.payload.id);
        if (index !== -1) {
          state.accidents[index] = { ...state.accidents[index], ...action.payload };
        }
      })
      
      // حذف حادث
      .addCase(deleteAccident.fulfilled, (state, action) => {
        state.accidents = state.accidents.filter(a => a.id !== action.payload);
      })
      
      // جلب المخالفات
      .addCase(fetchViolations.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchViolations.fulfilled, (state, action) => {
        state.loading = false;
        state.violations = action.payload;
      })
      .addCase(fetchViolations.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // إضافة مخالفة
      .addCase(createViolation.fulfilled, (state, action) => {
        state.violations.unshift(action.payload);
      })
      
      // تحديث مخالفة
      .addCase(updateViolation.fulfilled, (state, action) => {
        const index = state.violations.findIndex(v => v.id === action.payload.id);
        if (index !== -1) {
          state.violations[index] = { ...state.violations[index], ...action.payload };
        }
      })
      
      // حذف مخالفة
      .addCase(deleteViolation.fulfilled, (state, action) => {
        state.violations = state.violations.filter(v => v.id !== action.payload);
      })
      
      // دفع مخالفة
      .addCase(payViolation.fulfilled, (state, action) => {
        const index = state.violations.findIndex(v => v.id === action.payload.id);
        if (index !== -1) {
          state.violations[index].payment_status = 'paid';
        }
      })
      
      // جلب الإحصائيات
      .addCase(fetchAccidentsStats.fulfilled, (state, action) => {
        state.stats = action.payload;
      })
      
      // جلب سجل السائق
      .addCase(fetchDriverRecord.fulfilled, (state, action) => {
        state.driverRecord = action.payload;
      });
  },
});

export const { clearError, clearCurrentAccident, setFilters, resetFilters } = accidentsSlice.actions;
export default accidentsSlice.reducer;

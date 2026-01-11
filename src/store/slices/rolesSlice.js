import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

// جلب جميع الأدوار
export const fetchRoles = createAsyncThunk('roles/fetchRoles', async (_, { rejectWithValue }) => {
  try {
    const response = await api.get('/roles');
    return response.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'خطأ في جلب الأدوار');
  }
});

// جلب دور واحد مع صلاحياته
export const fetchRole = createAsyncThunk('roles/fetchRole', async (id, { rejectWithValue }) => {
  try {
    const response = await api.get(`/roles/${id}`);
    return response.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'خطأ في جلب الدور');
  }
});

// جلب جميع الصلاحيات
export const fetchPermissions = createAsyncThunk('roles/fetchPermissions', async (_, { rejectWithValue }) => {
  try {
    const response = await api.get('/roles/permissions/all');
    return response.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'خطأ في جلب الصلاحيات');
  }
});

// إضافة دور جديد
export const createRole = createAsyncThunk('roles/createRole', async (roleData, { rejectWithValue }) => {
  try {
    const response = await api.post('/roles', roleData);
    return response.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'خطأ في إضافة الدور');
  }
});

// تحديث دور
export const updateRole = createAsyncThunk('roles/updateRole', async ({ id, data }, { rejectWithValue }) => {
  try {
    const response = await api.put(`/roles/${id}`, data);
    return response.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'خطأ في تحديث الدور');
  }
});

// حذف دور
export const deleteRole = createAsyncThunk('roles/deleteRole', async (id, { rejectWithValue }) => {
  try {
    await api.delete(`/roles/${id}`);
    return id;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'خطأ في حذف الدور');
  }
});

// جلب صلاحيات المستخدم الحالي
export const fetchMyPermissions = createAsyncThunk('roles/fetchMyPermissions', async (_, { rejectWithValue }) => {
  try {
    const response = await api.get('/roles/my/permissions');
    return response.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'خطأ في جلب الصلاحيات');
  }
});

const rolesSlice = createSlice({
  name: 'roles',
  initialState: {
    roles: [],
    permissions: [],
    groupedPermissions: {},
    myPermissions: [],
    isAdmin: false,
    selectedRole: null,
    loading: false,
    error: null,
  },
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setSelectedRole: (state, action) => {
      state.selectedRole = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      // جلب الأدوار
      .addCase(fetchRoles.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchRoles.fulfilled, (state, action) => {
        state.loading = false;
        state.roles = action.payload;
      })
      .addCase(fetchRoles.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // جلب دور واحد
      .addCase(fetchRole.fulfilled, (state, action) => {
        state.selectedRole = action.payload;
      })
      // جلب الصلاحيات
      .addCase(fetchPermissions.fulfilled, (state, action) => {
        state.permissions = action.payload.permissions;
        state.groupedPermissions = action.payload.grouped;
      })
      // إضافة دور
      .addCase(createRole.fulfilled, (state) => {
        state.loading = false;
      })
      // حذف دور
      .addCase(deleteRole.fulfilled, (state, action) => {
        state.roles = state.roles.filter(r => r.id !== action.payload);
      })
      // صلاحيات المستخدم
      .addCase(fetchMyPermissions.fulfilled, (state, action) => {
        state.myPermissions = action.payload.permissions;
        state.isAdmin = action.payload.isAdmin;
      });
  },
});

export const { clearError, setSelectedRole } = rolesSlice.actions;
export default rolesSlice.reducer;

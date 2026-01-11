# 🔄 مثال: تحديث Redux Slice للعمل مع Backend API

## 📝 مثال عملي: driversSlice

### قبل (بيانات ثابتة):

```javascript
import { createSlice } from '@reduxjs/toolkit';

const driversSlice = createSlice({
  name: 'drivers',
  initialState: {
    drivers: [
      { id: 1, name: 'أحمد', phone: '0501234567', ... },
      { id: 2, name: 'محمد', phone: '0507654321', ... }
    ]
  },
  reducers: {
    addDriver: (state, action) => {
      state.drivers.push(action.payload);
    }
  }
});
```

### بعد (مع Backend API):

```javascript
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { driversAPI } from '../../services/api';
import { toast } from 'react-toastify';

// Async Thunks
export const fetchDrivers = createAsyncThunk(
  'drivers/fetchDrivers',
  async (_, { rejectWithValue }) => {
    try {
      const response = await driversAPI.getAll();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'حدث خطأ');
    }
  }
);

export const addDriver = createAsyncThunk(
  'drivers/addDriver',
  async (driverData, { rejectWithValue }) => {
    try {
      const response = await driversAPI.create(driverData);
      toast.success('تم إضافة السائق بنجاح');
      return response.data;
    } catch (error) {
      toast.error(error.response?.data?.message || 'حدث خطأ');
      return rejectWithValue(error.response?.data?.message);
    }
  }
);

export const updateDriver = createAsyncThunk(
  'drivers/updateDriver',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      await driversAPI.update(id, data);
      toast.success('تم تحديث السائق بنجاح');
      return { id, data };
    } catch (error) {
      toast.error(error.response?.data?.message || 'حدث خطأ');
      return rejectWithValue(error.response?.data?.message);
    }
  }
);

export const deleteDriver = createAsyncThunk(
  'drivers/deleteDriver',
  async (id, { rejectWithValue }) => {
    try {
      await driversAPI.delete(id);
      toast.success('تم حذف السائق بنجاح');
      return id;
    } catch (error) {
      toast.error(error.response?.data?.message || 'حدث خطأ');
      return rejectWithValue(error.response?.data?.message);
    }
  }
);

const driversSlice = createSlice({
  name: 'drivers',
  initialState: {
    drivers: [],
    loading: false,
    error: null,
    searchQuery: '',
    filterStatus: 'all'
  },
  reducers: {
    setSearchQuery: (state, action) => {
      state.searchQuery = action.payload;
    },
    setFilterStatus: (state, action) => {
      state.filterStatus = action.payload;
    }
  },
  extraReducers: (builder) => {
    builder
      // Fetch Drivers
      .addCase(fetchDrivers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDrivers.fulfilled, (state, action) => {
        state.loading = false;
        state.drivers = action.payload;
      })
      .addCase(fetchDrivers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Add Driver
      .addCase(addDriver.pending, (state) => {
        state.loading = true;
      })
      .addCase(addDriver.fulfilled, (state, action) => {
        state.loading = false;
        // سيتم جلب البيانات من جديد
      })
      .addCase(addDriver.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Update Driver
      .addCase(updateDriver.fulfilled, (state, action) => {
        const index = state.drivers.findIndex(d => d.id === action.payload.id);
        if (index !== -1) {
          state.drivers[index] = { ...state.drivers[index], ...action.payload.data };
        }
      })
      
      // Delete Driver
      .addCase(deleteDriver.fulfilled, (state, action) => {
        state.drivers = state.drivers.filter(d => d.id !== action.payload);
      });
  }
});

export const { setSearchQuery, setFilterStatus } = driversSlice.actions;
export default driversSlice.reducer;
```

---

## 🎨 استخدام في Component

### قبل:

```javascript
import { useDispatch } from 'react-redux';
import { addDriver } from '../store/slices/driversSlice';

const DriverModal = () => {
  const dispatch = useDispatch();

  const handleSubmit = (data) => {
    dispatch(addDriver(data));
  };
};
```

### بعد:

```javascript
import { useDispatch, useSelector } from 'react-redux';
import { useEffect } from 'react';
import { fetchDrivers, addDriver } from '../store/slices/driversSlice';

const Drivers = () => {
  const dispatch = useDispatch();
  const { drivers, loading, error } = useSelector((state) => state.drivers);

  // جلب البيانات عند تحميل الصفحة
  useEffect(() => {
    dispatch(fetchDrivers());
  }, [dispatch]);

  const handleAddDriver = async (data) => {
    await dispatch(addDriver(data));
    // إعادة جلب البيانات بعد الإضافة
    dispatch(fetchDrivers());
  };

  if (loading) return <div>جاري التحميل...</div>;
  if (error) return <div>خطأ: {error}</div>;

  return (
    <div>
      {drivers.map(driver => (
        <div key={driver.id}>{driver.name}</div>
      ))}
    </div>
  );
};
```

---

## 🔐 تحديث authSlice

```javascript
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { authAPI } from '../../services/api';
import { toast } from 'react-toastify';

export const login = createAsyncThunk(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    try {
      const response = await authAPI.login(credentials);
      
      // حفظ التوكن
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      
      toast.success('تم تسجيل الدخول بنجاح');
      return response.data;
    } catch (error) {
      toast.error('اسم المستخدم أو كلمة المرور غير صحيحة');
      return rejectWithValue(error.response?.data?.message);
    }
  }
);

export const logout = createAsyncThunk(
  'auth/logout',
  async () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    toast.info('تم تسجيل الخروج');
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: JSON.parse(localStorage.getItem('user')) || null,
    token: localStorage.getItem('token') || null,
    isAuthenticated: !!localStorage.getItem('token'),
    loading: false,
    error: null
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = true;
        state.user = action.payload.user;
        state.token = action.payload.token;
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(logout.fulfilled, (state) => {
        state.isAuthenticated = false;
        state.user = null;
        state.token = null;
      });
  }
});

export default authSlice.reducer;
```

---

## 📱 استخدام في صفحة Login

```javascript
import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { login } from '../store/slices/authSlice';

const Login = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error } = useSelector((state) => state.auth);
  
  const [credentials, setCredentials] = useState({
    username: '',
    password: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const result = await dispatch(login(credentials));
    
    if (result.type === 'auth/login/fulfilled') {
      navigate('/');
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="text"
        value={credentials.username}
        onChange={(e) => setCredentials({ ...credentials, username: e.target.value })}
        placeholder="اسم المستخدم"
      />
      <input
        type="password"
        value={credentials.password}
        onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
        placeholder="كلمة المرور"
      />
      <button type="submit" disabled={loading}>
        {loading ? 'جاري تسجيل الدخول...' : 'تسجيل الدخول'}
      </button>
      {error && <div className="error">{error}</div>}
    </form>
  );
};
```

---

## 🎯 الخلاصة

### التغييرات الرئيسية:

1. ✅ استيراد `createAsyncThunk` من Redux Toolkit
2. ✅ استيراد API services
3. ✅ إنشاء async thunks لكل عملية
4. ✅ إضافة loading و error states
5. ✅ استخدام extraReducers بدلاً من reducers
6. ✅ معالجة الأخطاء وإظهار رسائل
7. ✅ جلب البيانات عند تحميل الصفحة

### الفوائد:

- ✅ بيانات حقيقية من قاعدة البيانات
- ✅ بيانات محفوظة بشكل دائم
- ✅ مزامنة بين المستخدمين
- ✅ أمان أفضل
- ✅ قابلية للتوسع

---

**الآن يمكنك تطبيق نفس النمط على جميع Slices الأخرى! 🚀**

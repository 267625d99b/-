import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import dashboardReducer from './slices/dashboardSlice';
import driversReducer from './slices/driversSlice';
import vehiclesReducer from './slices/vehiclesSlice';
import notificationsReducer from './slices/notificationsSlice';
import paymentsReducer from './slices/paymentsSlice';
import debtsReducer from './slices/debtsSlice';
import ownershipVehiclesReducer from './slices/ownershipVehiclesSlice';
import expensesReducer from './slices/expensesSlice';
import maintenanceReducer from './slices/maintenanceSlice';
import insuranceReducer from './slices/insuranceSlice';
import licensesReducer from './slices/licensesSlice';
import rolesReducer from './slices/rolesSlice';
import accidentsReducer from './slices/accidentsSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    dashboard: dashboardReducer,
    drivers: driversReducer,
    vehicles: vehiclesReducer,
    notifications: notificationsReducer,
    payments: paymentsReducer,
    debts: debtsReducer,
    ownershipVehicles: ownershipVehiclesReducer,
    expenses: expensesReducer,
    maintenance: maintenanceReducer,
    insurance: insuranceReducer,
    licenses: licensesReducer,
    roles: rolesReducer,
    accidents: accidentsReducer,
  },
});

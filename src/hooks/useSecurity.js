/**
 * Security Hooks - خطافات الأمان
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  isSessionValid,
  getSessionRemainingMinutes,
  startActivityMonitoring,
  checkRateLimit,
  validatePassword,
  getBrowserFingerprint
} from '../utils/security';
import api from '../services/api';

/**
 * Hook للتحقق من صلاحية الجلسة
 */
export const useSessionValidation = (redirectOnInvalid = true) => {
  const [isValid, setIsValid] = useState(true);
  const [remainingMinutes, setRemainingMinutes] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    const checkSession = () => {
      const valid = isSessionValid();
      setIsValid(valid);
      setRemainingMinutes(getSessionRemainingMinutes());

      if (!valid && redirectOnInvalid) {
        localStorage.removeItem('token');
        localStorage.removeItem('auth');
        navigate('/login');
      }
    };

    checkSession();
    const interval = setInterval(checkSession, 60000);

    return () => clearInterval(interval);
  }, [navigate, redirectOnInvalid]);

  return { isValid, remainingMinutes };
};

/**
 * Hook لمراقبة النشاط وتسجيل الخروج التلقائي
 */
export const useInactivityLogout = (timeoutMinutes = 30) => {
  const navigate = useNavigate();

  useEffect(() => {
    const handleInactivity = () => {
      localStorage.removeItem('token');
      localStorage.removeItem('auth');
      toast.warning('تم تسجيل الخروج بسبب عدم النشاط');
      navigate('/login');
    };

    const stopMonitoring = startActivityMonitoring(handleInactivity, timeoutMinutes);

    return () => stopMonitoring();
  }, [navigate, timeoutMinutes]);
};

/**
 * Hook للتحقق من قوة كلمة المرور
 */
export const usePasswordValidation = (password) => {
  const [validation, setValidation] = useState({
    isValid: false,
    errors: [],
    warnings: [],
    strength: { score: 0, level: 'weak', text: 'ضعيفة', color: 'red' }
  });

  useEffect(() => {
    if (password) {
      setValidation(validatePassword(password));
    } else {
      setValidation({
        isValid: false,
        errors: [],
        warnings: [],
        strength: { score: 0, level: 'weak', text: 'ضعيفة', color: 'red' }
      });
    }
  }, [password]);

  return validation;
};

/**
 * Hook للحماية من الطلبات المتكررة
 */
export const useRateLimit = (action, maxAttempts = 5, windowMs = 60000) => {
  const [isBlocked, setIsBlocked] = useState(false);
  const [remaining, setRemaining] = useState(maxAttempts);
  const [resetIn, setResetIn] = useState(0);

  const checkLimit = useCallback(() => {
    const result = checkRateLimit(action, maxAttempts, windowMs);
    setIsBlocked(!result.allowed);
    setRemaining(result.remaining);
    setResetIn(result.resetIn || 0);
    return result.allowed;
  }, [action, maxAttempts, windowMs]);

  useEffect(() => {
    if (resetIn > 0) {
      const timer = setTimeout(() => {
        setIsBlocked(false);
        setRemaining(maxAttempts);
        setResetIn(0);
      }, resetIn * 1000);
      return () => clearTimeout(timer);
    }
  }, [resetIn, maxAttempts]);

  return { isBlocked, remaining, resetIn, checkLimit };
};

/**
 * Hook لتجديد Token تلقائياً
 */
export const useTokenRefresh = (refreshBeforeMinutes = 5) => {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const refreshTimeoutRef = useRef(null);

  const refreshToken = useCallback(async () => {
    if (isRefreshing) return;

    setIsRefreshing(true);
    try {
      const response = await api.post('/auth/refresh');
      if (response.data?.token) {
        localStorage.setItem('token', response.data.token);
        const auth = localStorage.getItem('auth');
        if (auth) {
          const parsedAuth = JSON.parse(auth);
          parsedAuth.token = response.data.token;
          localStorage.setItem('auth', JSON.stringify(parsedAuth));
        }
        return true;
      }
    } catch (error) {
      console.error('فشل تجديد Token:', error);
      return false;
    } finally {
      setIsRefreshing(false);
    }
  }, [isRefreshing]);

  useEffect(() => {
    const scheduleRefresh = () => {
      const remaining = getSessionRemainingMinutes();
      
      if (remaining <= refreshBeforeMinutes && remaining > 0) {
        refreshToken();
      } else if (remaining > refreshBeforeMinutes) {
        const delay = (remaining - refreshBeforeMinutes) * 60 * 1000;
        refreshTimeoutRef.current = setTimeout(refreshToken, delay);
      }
    };

    scheduleRefresh();
    const interval = setInterval(scheduleRefresh, 60000);

    return () => {
      clearInterval(interval);
      if (refreshTimeoutRef.current) {
        clearTimeout(refreshTimeoutRef.current);
      }
    };
  }, [refreshToken, refreshBeforeMinutes]);

  return { isRefreshing, refreshToken };
};

/**
 * Hook للحصول على بصمة المتصفح
 */
export const useBrowserFingerprint = () => {
  const [fingerprint, setFingerprint] = useState('');

  useEffect(() => {
    setFingerprint(getBrowserFingerprint());
  }, []);

  return fingerprint;
};

/**
 * Hook لتسجيل محاولات تسجيل الدخول الفاشلة
 */
export const useLoginAttempts = () => {
  const [attempts, setAttempts] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [lockUntil, setLockUntil] = useState(null);

  const MAX_ATTEMPTS = 5;
  const LOCK_DURATION = 15 * 60 * 1000; // 15 دقيقة

  useEffect(() => {
    const stored = localStorage.getItem('loginAttempts');
    if (stored) {
      const data = JSON.parse(stored);
      setAttempts(data.attempts);
      if (data.lockUntil && new Date(data.lockUntil) > new Date()) {
        setIsLocked(true);
        setLockUntil(new Date(data.lockUntil));
      }
    }
  }, []);

  const recordFailedAttempt = useCallback(() => {
    const newAttempts = attempts + 1;
    setAttempts(newAttempts);

    if (newAttempts >= MAX_ATTEMPTS) {
      const lockTime = new Date(Date.now() + LOCK_DURATION);
      setIsLocked(true);
      setLockUntil(lockTime);
      localStorage.setItem('loginAttempts', JSON.stringify({
        attempts: newAttempts,
        lockUntil: lockTime.toISOString()
      }));
    } else {
      localStorage.setItem('loginAttempts', JSON.stringify({
        attempts: newAttempts,
        lockUntil: null
      }));
    }
  }, [attempts]);

  const resetAttempts = useCallback(() => {
    setAttempts(0);
    setIsLocked(false);
    setLockUntil(null);
    localStorage.removeItem('loginAttempts');
  }, []);

  const getRemainingLockTime = useCallback(() => {
    if (!lockUntil) return 0;
    const remaining = lockUntil.getTime() - Date.now();
    return Math.max(0, Math.ceil(remaining / 1000 / 60));
  }, [lockUntil]);

  return {
    attempts,
    isLocked,
    lockUntil,
    remainingAttempts: MAX_ATTEMPTS - attempts,
    remainingLockMinutes: getRemainingLockTime(),
    recordFailedAttempt,
    resetAttempts
  };
};

export default {
  useSessionValidation,
  useInactivityLogout,
  usePasswordValidation,
  useRateLimit,
  useTokenRefresh,
  useBrowserFingerprint,
  useLoginAttempts
};

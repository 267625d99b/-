/**
 * Global Search Component - مكون البحث الشامل
 * يبحث في السائقين والمركبات والمدفوعات وغيرها
 */
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiSearch, FiX, FiUsers, FiTruck, FiDollarSign, FiFileText,
  FiClock, FiArrowLeft, FiCommand, FiLoader
} from 'react-icons/fi';
import api from '../../services/api';

// أيقونات وألوان الفئات
const categoryConfig = {
  drivers: { 
    icon: FiUsers, 
    color: 'text-blue-500', 
    bg: 'bg-blue-100',
    label: 'السائقين',
    path: '/drivers'
  },
  vehicles: { 
    icon: FiTruck, 
    color: 'text-green-500', 
    bg: 'bg-green-100',
    label: 'المركبات',
    path: '/vehicles'
  },
  payments: { 
    icon: FiDollarSign, 
    color: 'text-purple-500', 
    bg: 'bg-purple-100',
    label: 'المدفوعات',
    path: '/payments'
  },
  contracts: { 
    icon: FiFileText, 
    color: 'text-orange-500', 
    bg: 'bg-orange-100',
    label: 'العقود',
    path: '/contracts'
  }
};

// عمليات البحث الأخيرة
const MAX_RECENT_SEARCHES = 5;

const GlobalSearch = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [recentSearches, setRecentSearches] = useState([]);
  const [activeCategory, setActiveCategory] = useState('all');
  
  const inputRef = useRef(null);
  const resultsRef = useRef(null);
  const navigate = useNavigate();
  
  // Debounce محلي
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  // تحميل عمليات البحث الأخيرة
  useEffect(() => {
    const saved = localStorage.getItem('recentSearches');
    if (saved) {
      try {
        setRecentSearches(JSON.parse(saved));
      } catch (e) {
        setRecentSearches([]);
      }
    }
  }, []);

  // التركيز على حقل البحث عند الفتح
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  // البحث عند تغيير النص
  useEffect(() => {
    if (debouncedQuery.length >= 2) {
      performSearch(debouncedQuery);
    } else {
      setResults([]);
    }
  }, [debouncedQuery]);

  // إعادة تعيين الفهرس عند تغيير النتائج
  useEffect(() => {
    setSelectedIndex(0);
  }, [results]);

  // البحث في API
  const performSearch = async (searchQuery) => {
    setLoading(true);
    try {
      const response = await api.get('/search', {
        params: { 
          q: searchQuery,
          category: activeCategory !== 'all' ? activeCategory : undefined
        }
      });
      
      setResults(response.data?.results || []);
    } catch (error) {
      console.error('خطأ في البحث:', error);
      // بحث محلي كـ fallback
      performLocalSearch(searchQuery);
    } finally {
      setLoading(false);
    }
  };

  // بحث محلي (fallback)
  const performLocalSearch = async (searchQuery) => {
    try {
      const searchResults = [];
      const q = searchQuery.toLowerCase();

      // البحث في السائقين
      if (activeCategory === 'all' || activeCategory === 'drivers') {
        const driversRes = await api.get('/drivers');
        const drivers = driversRes.data || [];
        drivers.filter(d => 
          d.name?.toLowerCase().includes(q) || 
          d.phone?.includes(q) ||
          d.national_id?.includes(q)
        ).slice(0, 5).forEach(d => {
          searchResults.push({
            id: d.id,
            title: d.name,
            subtitle: d.phone || d.national_id,
            category: 'drivers',
            data: d
          });
        });
      }

      // البحث في المركبات
      if (activeCategory === 'all' || activeCategory === 'vehicles') {
        const vehiclesRes = await api.get('/vehicles');
        const vehicles = vehiclesRes.data || [];
        vehicles.filter(v => 
          v.plate_number?.toLowerCase().includes(q) || 
          v.brand?.toLowerCase().includes(q) ||
          v.model?.toLowerCase().includes(q)
        ).slice(0, 5).forEach(v => {
          searchResults.push({
            id: v.id,
            title: v.plate_number,
            subtitle: `${v.brand} ${v.model}`,
            category: 'vehicles',
            data: v
          });
        });
      }

      setResults(searchResults);
    } catch (error) {
      console.error('خطأ في البحث المحلي:', error);
      setResults([]);
    }
  };

  // حفظ البحث في السجل
  const saveToRecent = (item) => {
    const newRecent = [
      { query: item.title, category: item.category, id: item.id },
      ...recentSearches.filter(r => r.id !== item.id)
    ].slice(0, MAX_RECENT_SEARCHES);
    
    setRecentSearches(newRecent);
    localStorage.setItem('recentSearches', JSON.stringify(newRecent));
  };

  // التنقل إلى النتيجة
  const navigateToResult = (item) => {
    saveToRecent(item);
    onClose();
    
    const config = categoryConfig[item.category];
    if (config) {
      navigate(`${config.path}/${item.id}`);
    }
  };

  // معالجة لوحة المفاتيح
  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => Math.min(prev + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter' && results[selectedIndex]) {
      navigateToResult(results[selectedIndex]);
    }
  };

  // مسح البحث
  const clearSearch = () => {
    setQuery('');
    setResults([]);
    inputRef.current?.focus();
  };

  // مسح السجل
  const clearRecentSearches = () => {
    setRecentSearches([]);
    localStorage.removeItem('recentSearches');
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-start justify-center pt-[10vh]"
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <motion.div
          initial={{ opacity: 0, y: -20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.95 }}
          className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden"
          onKeyDown={handleKeyDown}
        >
          {/* Search Input */}
          <div className="relative border-b dark:border-gray-700">
            <FiSearch className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث عن سائق، مركبة، مدفوعات..."
              className="w-full pr-12 pl-12 py-4 text-lg bg-transparent outline-none dark:text-white"
              autoComplete="off"
            />
            {query && (
              <button
                onClick={clearSearch}
                className="absolute left-4 top-1/2 -translate-y-1/2 p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full"
              >
                <FiX className="w-5 h-5 text-gray-400" />
              </button>
            )}
          </div>

          {/* Category Filters */}
          <div className="flex items-center gap-2 px-4 py-2 border-b dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
            <button
              onClick={() => setActiveCategory('all')}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                activeCategory === 'all'
                  ? 'bg-blue-500 text-white'
                  : 'bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
              }`}
            >
              الكل
            </button>
            {Object.entries(categoryConfig).map(([key, config]) => (
              <button
                key={key}
                onClick={() => setActiveCategory(key)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors flex items-center gap-1.5 ${
                  activeCategory === key
                    ? 'bg-blue-500 text-white'
                    : 'bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-600'
                }`}
              >
                <config.icon className="w-3.5 h-3.5" />
                {config.label}
              </button>
            ))}
          </div>

          {/* Results */}
          <div ref={resultsRef} className="max-h-[50vh] overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <FiLoader className="w-8 h-8 text-blue-500 animate-spin" />
              </div>
            ) : query.length >= 2 && results.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <FiSearch className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>لا توجد نتائج لـ "{query}"</p>
              </div>
            ) : results.length > 0 ? (
              <div className="py-2">
                {results.map((item, index) => {
                  const config = categoryConfig[item.category];
                  const Icon = config?.icon || FiFileText;
                  
                  return (
                    <button
                      key={`${item.category}-${item.id}`}
                      onClick={() => navigateToResult(item)}
                      className={`w-full flex items-center gap-3 px-4 py-3 text-right transition-colors ${
                        index === selectedIndex
                          ? 'bg-blue-50 dark:bg-blue-900/30'
                          : 'hover:bg-gray-50 dark:hover:bg-gray-700/50'
                      }`}
                    >
                      <div className={`p-2 rounded-lg ${config?.bg || 'bg-gray-100'}`}>
                        <Icon className={`w-5 h-5 ${config?.color || 'text-gray-500'}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-800 dark:text-white truncate">
                          {item.title}
                        </p>
                        <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                          {item.subtitle}
                        </p>
                      </div>
                      <span className="text-xs text-gray-400 dark:text-gray-500">
                        {config?.label}
                      </span>
                      <FiArrowLeft className="w-4 h-4 text-gray-300" />
                    </button>
                  );
                })}
              </div>
            ) : recentSearches.length > 0 && !query ? (
              <div className="py-2">
                <div className="flex items-center justify-between px-4 py-2">
                  <span className="text-sm font-medium text-gray-500 dark:text-gray-400 flex items-center gap-2">
                    <FiClock className="w-4 h-4" />
                    عمليات البحث الأخيرة
                  </span>
                  <button
                    onClick={clearRecentSearches}
                    className="text-xs text-red-500 hover:text-red-600"
                  >
                    مسح الكل
                  </button>
                </div>
                {recentSearches.map((item, index) => {
                  const config = categoryConfig[item.category];
                  const Icon = config?.icon || FiFileText;
                  
                  return (
                    <button
                      key={index}
                      onClick={() => {
                        setQuery(item.query);
                        navigateToResult({ ...item, title: item.query });
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-right hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                    >
                      <FiClock className="w-4 h-4 text-gray-300" />
                      <span className="flex-1 text-gray-600 dark:text-gray-300">{item.query}</span>
                      <span className={`text-xs ${config?.color || 'text-gray-400'}`}>
                        {config?.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : !query ? (
              <div className="py-8 text-center text-gray-400">
                <p className="text-sm">ابدأ الكتابة للبحث...</p>
                <p className="text-xs mt-2 flex items-center justify-center gap-1">
                  <kbd className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 rounded text-xs">Esc</kbd>
                  للإغلاق
                </p>
              </div>
            ) : null}
          </div>

          {/* Footer */}
          <div className="px-4 py-2 border-t dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 flex items-center justify-between text-xs text-gray-400">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-white dark:bg-gray-700 rounded border dark:border-gray-600">↑</kbd>
                <kbd className="px-1.5 py-0.5 bg-white dark:bg-gray-700 rounded border dark:border-gray-600">↓</kbd>
                للتنقل
              </span>
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-white dark:bg-gray-700 rounded border dark:border-gray-600">Enter</kbd>
                للفتح
              </span>
            </div>
            <span className="flex items-center gap-1">
              <FiCommand className="w-3 h-3" />
              <kbd className="px-1.5 py-0.5 bg-white dark:bg-gray-700 rounded border dark:border-gray-600">K</kbd>
              للبحث السريع
            </span>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

// زر البحث للـ Header
export const SearchButton = ({ onClick }) => {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-xl transition-colors"
    >
      <FiSearch className="w-4 h-4 text-gray-500 dark:text-gray-400" />
      <span className="text-sm text-gray-500 dark:text-gray-400">بحث...</span>
      <kbd className="hidden sm:inline-flex items-center gap-0.5 px-2 py-0.5 bg-white dark:bg-gray-600 rounded text-xs text-gray-400 border dark:border-gray-500">
        <FiCommand className="w-3 h-3" />K
      </kbd>
    </button>
  );
};

// Hook للاختصار Cmd+K
export const useGlobalSearchShortcut = (onOpen) => {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        onOpen();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onOpen]);
};

export default GlobalSearch;

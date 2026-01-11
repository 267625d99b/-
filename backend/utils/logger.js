/**
 * Logger Utility - نظام تسجيل الأحداث
 */

const fs = require('fs');
const path = require('path');

// مستويات التسجيل
const LOG_LEVELS = {
  ERROR: 0,
  WARN: 1,
  INFO: 2,
  DEBUG: 3
};

// الألوان للـ console
const COLORS = {
  ERROR: '\x1b[31m',
  WARN: '\x1b[33m',
  INFO: '\x1b[36m',
  DEBUG: '\x1b[90m',
  RESET: '\x1b[0m'
};

class Logger {
  constructor(options = {}) {
    this.level = LOG_LEVELS[options.level?.toUpperCase()] ?? LOG_LEVELS.INFO;
    this.logToFile = options.logToFile ?? false;
    this.logDir = options.logDir ?? path.join(__dirname, '../logs');
    this.maxFileSize = options.maxFileSize ?? 10 * 1024 * 1024; // 10MB
    
    if (this.logToFile) {
      this.ensureLogDir();
    }
  }

  ensureLogDir() {
    if (!fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }
  }

  formatMessage(level, message, meta = {}) {
    const timestamp = new Date().toISOString();
    const metaStr = Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : '';
    return `[${timestamp}] [${level}] ${message}${metaStr}`;
  }

  log(level, message, meta = {}) {
    if (LOG_LEVELS[level] > this.level) return;

    const formattedMessage = this.formatMessage(level, message, meta);
    const color = COLORS[level] || COLORS.RESET;
    
    // طباعة في الـ console
    console.log(`${color}${formattedMessage}${COLORS.RESET}`);
    
    // كتابة في الملف
    if (this.logToFile) {
      this.writeToFile(level, formattedMessage);
    }
  }

  writeToFile(level, message) {
    const date = new Date().toISOString().split('T')[0];
    const filename = level === 'ERROR' ? `error-${date}.log` : `app-${date}.log`;
    const filepath = path.join(this.logDir, filename);
    
    fs.appendFileSync(filepath, message + '\n');
  }

  error(message, meta = {}) { this.log('ERROR', message, meta); }
  warn(message, meta = {}) { this.log('WARN', message, meta); }
  info(message, meta = {}) { this.log('INFO', message, meta); }
  debug(message, meta = {}) { this.log('DEBUG', message, meta); }

  // تسجيل الطلبات HTTP
  requestLogger() {
    return (req, res, next) => {
      const start = Date.now();
      res.on('finish', () => {
        const duration = Date.now() - start;
        this.info(`${req.method} ${req.originalUrl}`, {
          status: res.statusCode,
          duration: `${duration}ms`,
          ip: req.ip,
          userId: req.user?.id
        });
      });
      next();
    };
  }

  // تسجيل العمليات الحساسة
  auditLog(action, userId, details = {}) {
    this.info(`AUDIT: ${action}`, { userId, ...details });
  }
}

// إنشاء instance افتراضي
const logger = new Logger({
  level: process.env.LOG_LEVEL || 'INFO',
  logToFile: process.env.LOG_TO_FILE === 'true'
});

module.exports = { Logger, logger };
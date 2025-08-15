/**
 * Logging utility
 */
export class Logger {
  constructor(prefix = 'APP') {
    this.prefix = prefix;
    this.logLevel = process.env.LOG_LEVEL || 'info';
    
    // Log levels in order of priority
    this.levels = {
      error: 0,
      warn: 1,
      info: 2,
      debug: 3
    };
  }

  /**
   * Get current timestamp
   * @returns {string} Formatted timestamp
   */
  getTimestamp() {
    return new Date().toISOString();
  }

  /**
   * Format log message
   * @param {string} level - Log level
   * @param {string} message - Log message
   * @param {any} data - Additional data to log
   * @returns {string} Formatted log message
   */
  formatMessage(level, message, data = null) {
    const timestamp = this.getTimestamp();
    const prefix = this.prefix;
    
    let formatted = `[${timestamp}] [${level.toUpperCase()}] [${prefix}] ${message}`;
    
    if (data !== null && data !== undefined) {
      if (typeof data === 'object') {
        formatted += ` ${JSON.stringify(data)}`;
      } else {
        formatted += ` ${data}`;
      }
    }
    
    return formatted;
  }

  /**
   * Check if log level should be displayed
   * @param {string} level - Log level to check
   * @returns {boolean} True if level should be displayed
   */
  shouldLog(level) {
    const currentLevel = this.levels[this.logLevel] || 2;
    const messageLevel = this.levels[level] || 2;
    return messageLevel <= currentLevel;
  }

  /**
   * Log error message
   * @param {string} message - Error message
   * @param {any} data - Additional error data
   */
  error(message, data = null) {
    if (this.shouldLog('error')) {
      console.error(this.formatMessage('error', message, data));
    }
  }

  /**
   * Log warning message
   * @param {string} message - Warning message
   * @param {any} data - Additional warning data
   */
  warn(message, data = null) {
    if (this.shouldLog('warn')) {
      console.warn(this.formatMessage('warn', message, data));
    }
  }

  /**
   * Log info message
   * @param {string} message - Info message
   * @param {any} data - Additional info data
   */
  info(message, data = null) {
    if (this.shouldLog('info')) {
      console.info(this.formatMessage('info', message, data));
    }
  }

  /**
   * Log debug message
   * @param {string} message - Debug message
   * @param {any} data - Additional debug data
   */
  debug(message, data = null) {
    if (this.shouldLog('debug')) {
      console.debug(this.formatMessage('debug', message, data));
    }
  }

  /**
   * Log API request
   * @param {Object} req - Express request object
   * @param {string} method - HTTP method
   * @param {string} url - Request URL
   */
  logRequest(req, method, url) {
    this.info(`API Request: ${method} ${url}`, {
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Log API response
   * @param {string} method - HTTP method
   * @param {string} url - Request URL
   * @param {number} statusCode - Response status code
   * @param {number} responseTime - Response time in milliseconds
   */
  logResponse(method, url, statusCode, responseTime) {
    const level = statusCode >= 400 ? 'warn' : 'info';
    this[level](`API Response: ${method} ${url}`, {
      statusCode,
      responseTime: `${responseTime}ms`
    });
  }

  /**
   * Log performance metrics
   * @param {string} operation - Operation name
   * @param {number} duration - Duration in milliseconds
   * @param {any} metadata - Additional metadata
   */
  logPerformance(operation, duration, metadata = {}) {
    this.info(`Performance: ${operation}`, {
      duration: `${duration}ms`,
      ...metadata
    });
  }

  /**
   * Log cache operations
   * @param {string} operation - Cache operation (hit, miss, set, delete)
   * @param {string} key - Cache key
   * @param {any} metadata - Additional metadata
   */
  logCache(operation, key, metadata = {}) {
    this.debug(`Cache ${operation}: ${key}`, metadata);
  }

  /**
   * Log external API calls
   * @param {string} api - API name
   * @param {string} endpoint - API endpoint
   * @param {string} status - Call status (success, error, timeout)
   * @param {any} metadata - Additional metadata
   */
  logExternalAPI(api, endpoint, status, metadata = {}) {
    const level = status === 'success' ? 'info' : 'warn';
    this[level](`External API: ${api} ${endpoint}`, {
      status,
      ...metadata
    });
  }
}

// Create default logger instance
export const logger = new Logger('BOOKING-GURU');

// Export logger class for custom instances
export default Logger;

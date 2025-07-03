/**
 * Advanced Error Handling and Edge Case Management
 * Provides robust error handling, logging, and user-friendly error recovery
 */

// Error types and categories
export const ErrorTypes = {
  NETWORK: 'network',
  AUTH: 'authentication',
  VALIDATION: 'validation',
  GAME: 'game',
  STORAGE: 'storage',
  PERFORMANCE: 'performance',
  ACCESSIBILITY: 'accessibility',
  UNKNOWN: 'unknown'
};

export const ErrorSeverity = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical'
};

// Enhanced error class with context and recovery suggestions
export class GameError extends Error {
  constructor(message, type = ErrorTypes.UNKNOWN, severity = ErrorSeverity.MEDIUM, context = {}) {
    super(message);
    this.name = 'GameError';
    this.type = type;
    this.severity = severity;
    this.context = context;
    this.timestamp = new Date().toISOString();
    this.userAgent = navigator.userAgent;
    this.url = window.location.href;
    this.sessionId = this.generateSessionId();
  }

  generateSessionId() {
    return `session_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  }

  toJSON() {
    return {
      name: this.name,
      message: this.message,
      type: this.type,
      severity: this.severity,
      context: this.context,
      timestamp: this.timestamp,
      userAgent: this.userAgent,
      url: this.url,
      sessionId: this.sessionId,
      stack: this.stack
    };
  }
}

// Error handling manager
export class ErrorManager {
  constructor() {
    this.errors = [];
    this.maxErrors = 100;
    this.retryAttempts = new Map();
    this.maxRetries = 3;
    this.observers = [];
    
    // Set up global error handlers
    this.setupGlobalHandlers();
  }

  setupGlobalHandlers() {
    // Catch unhandled JavaScript errors
    window.addEventListener('error', (event) => {
      const error = new GameError(
        event.message || 'Unhandled JavaScript error',
        ErrorTypes.UNKNOWN,
        ErrorSeverity.HIGH,
        {
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno,
          error: event.error?.toString()
        }
      );
      this.handleError(error);
    });

    // Catch unhandled promise rejections
    window.addEventListener('unhandledrejection', (event) => {
      const error = new GameError(
        event.reason?.message || 'Unhandled promise rejection',
        ErrorTypes.UNKNOWN,
        ErrorSeverity.HIGH,
        {
          reason: event.reason?.toString(),
          promise: event.promise?.toString()
        }
      );
      this.handleError(error);
    });
  }

  // Handle and log errors
  handleError(error, options = {}) {
    const { silent = false, retry = false, context = {} } = options;

    // Enhance error with additional context
    if (context && Object.keys(context).length > 0) {
      error.context = { ...error.context, ...context };
    }

    // Add to error log
    this.addError(error);

    // Handle retry logic
    if (retry && this.shouldRetry(error)) {
      return this.scheduleRetry(error, options.retryCallback);
    }

    // Notify observers
    if (!silent) {
      this.notifyObservers('error-occurred', error);
    }

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.error('GameError:', error);
    }

    return error;
  }

  // Add error to internal log
  addError(error) {
    this.errors.unshift(error);
    
    // Keep only recent errors
    if (this.errors.length > this.maxErrors) {
      this.errors = this.errors.slice(0, this.maxErrors);
    }

    // Store critical errors in localStorage
    if (error.severity === ErrorSeverity.CRITICAL) {
      try {
        const criticalErrors = JSON.parse(localStorage.getItem('carDestroyer_criticalErrors') || '[]');
        criticalErrors.unshift(error.toJSON());
        localStorage.setItem('carDestroyer_criticalErrors', JSON.stringify(criticalErrors.slice(0, 10)));
      } catch (e) {
        console.warn('Could not save critical error to localStorage:', e);
      }
    }
  }

  // Retry logic
  shouldRetry(error) {
    const key = `${error.type}_${error.message}`;
    const attempts = this.retryAttempts.get(key) || 0;
    return attempts < this.maxRetries && 
           (error.type === ErrorTypes.NETWORK || error.type === ErrorTypes.STORAGE);
  }

  scheduleRetry(error, callback) {
    const key = `${error.type}_${error.message}`;
    const attempts = this.retryAttempts.get(key) || 0;
    
    this.retryAttempts.set(key, attempts + 1);
    
    const delay = Math.pow(2, attempts) * 1000; // Exponential backoff
    
    setTimeout(() => {
      if (callback) {
        try {
          callback();
        } catch (retryError) {
          this.handleError(new GameError(
            `Retry failed: ${retryError.message}`,
            error.type,
            error.severity,
            { originalError: error.toJSON(), retryAttempt: attempts + 1 }
          ));
        }
      }
    }, delay);

    return { willRetry: true, delay, attempt: attempts + 1 };
  }

  // Error recovery suggestions
  getRecoverySuggestion(error) {
    switch (error.type) {
      case ErrorTypes.NETWORK:
        return {
          title: 'Connection Problem',
          message: 'Please check your internet connection and try again.',
          actions: [
            { label: 'Retry', action: 'retry' },
            { label: 'Go Offline', action: 'offline' }
          ]
        };

      case ErrorTypes.AUTH:
        return {
          title: 'Authentication Error',
          message: 'There was a problem with your account. Please try logging in again.',
          actions: [
            { label: 'Retry Login', action: 'retry-auth' },
            { label: 'Reset Account', action: 'reset-account' }
          ]
        };

      case ErrorTypes.STORAGE:
        return {
          title: 'Storage Error',
          message: 'Unable to save your progress. Please free up some space and try again.',
          actions: [
            { label: 'Clear Cache', action: 'clear-cache' },
            { label: 'Continue Without Saving', action: 'continue' }
          ]
        };

      case ErrorTypes.GAME:
        return {
          title: 'Game Error',
          message: 'Something went wrong during gameplay. Your progress has been saved.',
          actions: [
            { label: 'Restart Level', action: 'restart-level' },
            { label: 'Return to Menu', action: 'return-menu' }
          ]
        };

      default:
        return {
          title: 'Unexpected Error',
          message: 'Something unexpected happened. Please try refreshing the page.',
          actions: [
            { label: 'Refresh Page', action: 'refresh' },
            { label: 'Report Issue', action: 'report' }
          ]
        };
    }
  }

  // Observer pattern for error notifications
  addObserver(callback) {
    this.observers.push(callback);
  }

  removeObserver(callback) {
    const index = this.observers.indexOf(callback);
    if (index > -1) {
      this.observers.splice(index, 1);
    }
  }

  notifyObservers(event, data) {
    this.observers.forEach(callback => {
      try {
        callback(event, data);
      } catch (error) {
        console.warn('Error in observer callback:', error);
      }
    });
  }
}

// Utility functions for common error scenarios
export const ErrorUtils = {
  // Safe localStorage operations
  safeLocalStorage: {
    getItem: (key) => {
      try {
        return localStorage.getItem(key);
      } catch (error) {
        throw new GameError(
          `Failed to read from localStorage: ${key}`,
          ErrorTypes.STORAGE,
          ErrorSeverity.LOW,
          { key, operation: 'getItem' }
        );
      }
    },

    setItem: (key, value) => {
      try {
        localStorage.setItem(key, value);
        return true;
      } catch (error) {
        throw new GameError(
          `Failed to write to localStorage: ${key}`,
          ErrorTypes.STORAGE,
          ErrorSeverity.MEDIUM,
          { key, operation: 'setItem', valueLength: value?.length }
        );
      }
    }
  },

  // Validation helpers
  validateRequired: (value, fieldName) => {
    if (value === null || value === undefined || value === '') {
      throw new GameError(
        `${fieldName} is required`,
        ErrorTypes.VALIDATION,
        ErrorSeverity.MEDIUM,
        { field: fieldName, value }
      );
    }
    return value;
  }
};

// Global error manager instance
export const errorManager = new ErrorManager();

export default errorManager; 
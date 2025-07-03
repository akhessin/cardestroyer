/**
 * Performance Monitoring and Optimization Utilities
 * Tracks FPS, memory usage, loading times, and provides optimization helpers
 */

class PerformanceMonitor {
  constructor() {
    this.metrics = {
      fps: 0,
      frameTime: 0,
      memory: null,
      loadTime: 0,
      renderTime: 0,
      interactions: 0
    };
    
    this.isMonitoring = false;
    this.frameCount = 0;
    this.lastTime = 0;
    this.frames = [];
    this.maxFrames = 60; // Keep last 60 frames for averaging
    
    // Performance thresholds
    this.thresholds = {
      fps: {
        excellent: 58,
        good: 45,
        fair: 30,
        poor: 20
      },
      memory: {
        warning: 50 * 1024 * 1024, // 50MB
        critical: 100 * 1024 * 1024 // 100MB
      }
    };
    
    this.observers = [];
    this.init();
  }
  
  init() {
    // Initialize performance timing
    this.startTime = performance.now();
    
    // Monitor page load performance
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        this.metrics.loadTime = performance.now() - this.startTime;
        this.notifyObservers('load', this.metrics.loadTime);
      });
    } else {
      this.metrics.loadTime = performance.now() - this.startTime;
    }
    
    // Start FPS monitoring
    this.startFPSMonitoring();
    
    // Monitor memory if available
    if (performance.memory) {
      this.startMemoryMonitoring();
    }
    
    // Monitor user interactions
    this.startInteractionMonitoring();
  }
  
  startFPSMonitoring() {
    this.isMonitoring = true;
    
    const frame = (currentTime) => {
      if (!this.isMonitoring) return;
      
      this.frameCount++;
      
      if (this.lastTime !== 0) {
        const frameTime = currentTime - this.lastTime;
        this.frames.push(frameTime);
        
        // Keep only the last N frames
        if (this.frames.length > this.maxFrames) {
          this.frames.shift();
        }
        
        // Calculate FPS
        if (this.frames.length >= 10) {
          const avgFrameTime = this.frames.reduce((a, b) => a + b, 0) / this.frames.length;
          this.metrics.fps = Math.round(1000 / avgFrameTime);
          this.metrics.frameTime = avgFrameTime;
          
          // Check for performance issues
          if (this.metrics.fps < this.thresholds.fps.poor) {
            this.notifyObservers('fps-poor', this.metrics.fps);
          }
        }
      }
      
      this.lastTime = currentTime;
      requestAnimationFrame(frame);
    };
    
    requestAnimationFrame(frame);
  }
  
  startMemoryMonitoring() {
    const checkMemory = () => {
      if (performance.memory) {
        this.metrics.memory = {
          used: performance.memory.usedJSHeapSize,
          total: performance.memory.totalJSHeapSize,
          limit: performance.memory.jsHeapSizeLimit
        };
        
        // Check for memory warnings
        if (this.metrics.memory.used > this.thresholds.memory.critical) {
          this.notifyObservers('memory-critical', this.metrics.memory);
        } else if (this.metrics.memory.used > this.thresholds.memory.warning) {
          this.notifyObservers('memory-warning', this.metrics.memory);
        }
      }
    };
    
    // Check memory every 5 seconds
    setInterval(checkMemory, 5000);
    checkMemory(); // Initial check
  }
  
  startInteractionMonitoring() {
    let interactionTimer;
    
    const logInteraction = () => {
      this.metrics.interactions++;
      clearTimeout(interactionTimer);
      interactionTimer = setTimeout(() => {
        this.notifyObservers('interaction-burst', this.metrics.interactions);
      }, 1000);
    };
    
    // Monitor various interaction types
    ['click', 'touchstart', 'keydown'].forEach(event => {
      document.addEventListener(event, logInteraction, { passive: true });
    });
  }
  
  // Measure render performance
  measureRender(name, fn) {
    const start = performance.now();
    const result = fn();
    const end = performance.now();
    
    this.metrics.renderTime = end - start;
    this.notifyObservers('render-time', { name, time: this.metrics.renderTime });
    
    return result;
  }
  
  // Measure async operation performance
  async measureAsync(name, fn) {
    const start = performance.now();
    const result = await fn();
    const end = performance.now();
    
    const time = end - start;
    this.notifyObservers('async-time', { name, time });
    
    return result;
  }
  
  // Add performance observer
  addObserver(callback) {
    this.observers.push(callback);
  }
  
  // Remove performance observer
  removeObserver(callback) {
    const index = this.observers.indexOf(callback);
    if (index > -1) {
      this.observers.splice(index, 1);
    }
  }
  
  // Notify all observers
  notifyObservers(event, data) {
    this.observers.forEach(callback => {
      try {
        callback(event, data);
      } catch (error) {
        console.warn('Performance observer error:', error);
      }
    });
  }
  
  // Get current metrics
  getMetrics() {
    return { ...this.metrics };
  }
  
  // Get performance score (0-100)
  getPerformanceScore() {
    let score = 100;
    
    // FPS score (40% weight)
    if (this.metrics.fps < this.thresholds.fps.poor) {
      score -= 40;
    } else if (this.metrics.fps < this.thresholds.fps.fair) {
      score -= 25;
    } else if (this.metrics.fps < this.thresholds.fps.good) {
      score -= 10;
    }
    
    // Memory score (30% weight)
    if (this.metrics.memory) {
      const memoryUsage = this.metrics.memory.used / this.metrics.memory.limit;
      if (memoryUsage > 0.8) {
        score -= 30;
      } else if (memoryUsage > 0.6) {
        score -= 15;
      } else if (memoryUsage > 0.4) {
        score -= 5;
      }
    }
    
    // Load time score (30% weight)
    if (this.metrics.loadTime > 5000) {
      score -= 30;
    } else if (this.metrics.loadTime > 3000) {
      score -= 15;
    } else if (this.metrics.loadTime > 2000) {
      score -= 5;
    }
    
    return Math.max(0, Math.round(score));
  }
  
  // Stop monitoring
  stopMonitoring() {
    this.isMonitoring = false;
  }
  
  // Generate performance report
  generateReport() {
    const score = this.getPerformanceScore();
    const grade = score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 70 ? 'C' : score >= 60 ? 'D' : 'F';
    
    return {
      score,
      grade,
      metrics: this.getMetrics(),
      recommendations: this.getRecommendations()
    };
  }
  
  // Get performance recommendations
  getRecommendations() {
    const recommendations = [];
    
    if (this.metrics.fps < this.thresholds.fps.good) {
      recommendations.push({
        type: 'fps',
        severity: 'high',
        message: 'Low frame rate detected. Consider reducing visual effects or particle count.',
        action: 'Disable some animations or reduce particle density'
      });
    }
    
    if (this.metrics.memory && this.metrics.memory.used > this.thresholds.memory.warning) {
      recommendations.push({
        type: 'memory',
        severity: 'medium',
        message: 'High memory usage detected. Consider cleaning up unused objects.',
        action: 'Clear caches or reduce object pooling size'
      });
    }
    
    if (this.metrics.loadTime > 3000) {
      recommendations.push({
        type: 'loading',
        severity: 'medium',
        message: 'Slow loading time detected. Consider lazy loading or code splitting.',
        action: 'Implement progressive loading or reduce initial bundle size'
      });
    }
    
    return recommendations;
  }
}

// Optimization utilities
export class OptimizationUtils {
  // Debounce function calls
  static debounce(func, wait, immediate = false) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        timeout = null;
        if (!immediate) func(...args);
      };
      const callNow = immediate && !timeout;
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
      if (callNow) func(...args);
    };
  }
  
  // Throttle function calls
  static throttle(func, limit) {
    let inThrottle;
    return function executedFunction(...args) {
      if (!inThrottle) {
        func.apply(this, args);
        inThrottle = true;
        setTimeout(() => inThrottle = false, limit);
      }
    };
  }
  
  // Lazy load images
  static lazyLoadImage(src, placeholder = null) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      
      if (placeholder) {
        img.src = placeholder;
        setTimeout(() => {
          img.src = src;
        }, 100);
      } else {
        img.src = src;
      }
    });
  }
  
  // Object pool for reducing garbage collection
  static createObjectPool(createFn, resetFn, initialSize = 10) {
    const pool = [];
    
    // Pre-fill pool
    for (let i = 0; i < initialSize; i++) {
      pool.push(createFn());
    }
    
    return {
      get() {
        return pool.length > 0 ? pool.pop() : createFn();
      },
      
      release(obj) {
        resetFn(obj);
        if (pool.length < initialSize * 2) { // Prevent unlimited growth
          pool.push(obj);
        }
      },
      
      size() {
        return pool.length;
      },
      
      clear() {
        pool.length = 0;
      }
    };
  }
  
  // Batch DOM updates
  static batchDOMUpdates(updates) {
    return new Promise(resolve => {
      requestAnimationFrame(() => {
        updates.forEach(update => update());
        resolve();
      });
    });
  }
  
  // Check if device is low-end
  static isLowEndDevice() {
    // Check various indicators of low-end devices
    const memory = navigator.deviceMemory || 4; // Default to 4GB if not available
    const cores = navigator.hardwareConcurrency || 4; // Default to 4 cores
    const connectionSpeed = navigator.connection?.effectiveType || '4g';
    
    return (
      memory <= 2 || 
      cores <= 2 || 
      connectionSpeed === 'slow-2g' || 
      connectionSpeed === '2g' ||
      /Android.*(?:4\.0|4\.1|4\.2|4\.3|4\.4)/.test(navigator.userAgent)
    );
  }
  
  // Get optimal settings for current device
  static getOptimalSettings() {
    const isLowEnd = this.isLowEndDevice();
    
    return {
      particles: {
        count: isLowEnd ? 20 : 50,
        density: isLowEnd ? 'low' : 'medium'
      },
      animations: {
        enabled: !isLowEnd,
        duration: isLowEnd ? 'fast' : 'normal'
      },
      audio: {
        enabled: true,
        quality: isLowEnd ? 'low' : 'high'
      },
      graphics: {
        quality: isLowEnd ? 'low' : 'high',
        shadows: !isLowEnd,
        effects: !isLowEnd
      }
    };
  }
}

// Memory management utilities
export class MemoryManager {
  constructor() {
    this.cleanupTasks = [];
    this.intervalId = null;
    this.isActive = true;
  }
  
  // Register cleanup task
  registerCleanup(task) {
    this.cleanupTasks.push(task);
  }
  
  // Unregister cleanup task
  unregisterCleanup(task) {
    const index = this.cleanupTasks.indexOf(task);
    if (index > -1) {
      this.cleanupTasks.splice(index, 1);
    }
  }
  
  // Force garbage collection (if available)
  forceGC() {
    if (window.gc) {
      window.gc();
    }
  }
  
  // Clean up all registered tasks
  cleanup() {
    this.cleanupTasks.forEach(task => {
      try {
        task();
      } catch (error) {
        console.warn('Cleanup task error:', error);
      }
    });
  }
  
  // Start periodic cleanup
  startPeriodicCleanup(interval = 30000) { // 30 seconds
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
    
    this.intervalId = setInterval(() => {
      if (this.isActive) {
        this.cleanup();
      }
    }, interval);
  }
  
  // Stop periodic cleanup
  stopPeriodicCleanup() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }
  
  // Destroy manager
  destroy() {
    this.isActive = false;
    this.stopPeriodicCleanup();
    this.cleanup();
    this.cleanupTasks = [];
  }
}

// Create global instances
export const performanceMonitor = new PerformanceMonitor();
export const memoryManager = new MemoryManager();

// Start memory management
memoryManager.startPeriodicCleanup();

// Export default performance monitor
export default performanceMonitor; 
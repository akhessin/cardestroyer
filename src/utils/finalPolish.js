/**
 * Final Polish Utilities
 * Analytics, user feedback, testing, and quality assurance features
 */

// User Analytics and Metrics
export class GameAnalytics {
  constructor() {
    this.sessionData = {
      sessionId: this.generateSessionId(),
      startTime: Date.now(),
      events: [],
      userAgent: navigator.userAgent,
      viewport: {
        width: window.innerWidth,
        height: window.innerHeight
      },
      performance: {
        loadTime: 0,
        renderTime: 0,
        interactions: 0
      }
    };

    this.setupAnalytics();
  }

  generateSessionId() {
    return `session_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  }

  setupAnalytics() {
    // Track page load time
    window.addEventListener('load', () => {
      this.sessionData.performance.loadTime = Date.now() - this.sessionData.startTime;
      this.trackEvent('page_loaded', { loadTime: this.sessionData.performance.loadTime });
    });

    // Track user interactions
    document.addEventListener('click', (e) => {
      this.sessionData.performance.interactions++;
      const element = e.target.closest('button, a, [role="button"]');
      if (element) {
        this.trackEvent('user_interaction', {
          type: 'click',
          element: element.tagName.toLowerCase(),
          className: element.className,
          text: element.textContent?.slice(0, 50)
        });
      }
    });

    // Track viewport changes
    window.addEventListener('resize', () => {
      this.sessionData.viewport = {
        width: window.innerWidth,
        height: window.innerHeight
      };
      this.trackEvent('viewport_changed', this.sessionData.viewport);
    });
  }

  trackEvent(eventName, data = {}) {
    const event = {
      name: eventName,
      timestamp: Date.now(),
      data: data,
      sessionTime: Date.now() - this.sessionData.startTime
    };

    this.sessionData.events.push(event);

    // Keep only recent events (last 100)
    if (this.sessionData.events.length > 100) {
      this.sessionData.events.shift();
    }

    // Log important events
    if (['error', 'game_start', 'level_complete', 'purchase'].includes(eventName)) {
      console.log(`Analytics: ${eventName}`, data);
    }
  }

  trackGameEvent(eventType, levelData = {}) {
    this.trackEvent('game_event', {
      type: eventType,
      level: levelData.level,
      score: levelData.score,
      time: levelData.time,
      lives: levelData.lives
    });
  }

  trackPerformance(metrics) {
    this.trackEvent('performance_metrics', {
      fps: metrics.fps,
      memory: metrics.memory,
      renderTime: metrics.renderTime
    });
  }

  getSessionSummary() {
    const summary = {
      sessionId: this.sessionData.sessionId,
      duration: Date.now() - this.sessionData.startTime,
      totalEvents: this.sessionData.events.length,
      interactions: this.sessionData.performance.interactions,
      loadTime: this.sessionData.performance.loadTime,
      viewport: this.sessionData.viewport,
      eventTypes: {}
    };

    // Count event types
    this.sessionData.events.forEach(event => {
      summary.eventTypes[event.name] = (summary.eventTypes[event.name] || 0) + 1;
    });

    return summary;
  }

  exportData() {
    return {
      session: this.sessionData,
      summary: this.getSessionSummary()
    };
  }
}

// User Feedback System
export class FeedbackManager {
  constructor() {
    this.feedback = [];
    this.categories = {
      BUG: 'bug',
      FEATURE: 'feature',
      UI: 'ui',
      PERFORMANCE: 'performance',
      ACCESSIBILITY: 'accessibility',
      GENERAL: 'general'
    };
  }

  collectFeedback(category, message, context = {}) {
    const feedback = {
      id: `feedback_${Date.now()}_${Math.random().toString(36).slice(2)}`,
      category: category,
      message: message,
      context: {
        ...context,
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent,
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight
        },
        url: window.location.href
      },
      status: 'new'
    };

    this.feedback.push(feedback);
    this.saveFeedback(feedback);
    
    return feedback.id;
  }

  saveFeedback(feedback) {
    try {
      const stored = JSON.parse(localStorage.getItem('carDestroyer_feedback') || '[]');
      stored.push(feedback);
      
      // Keep only last 50 feedback items
      const recent = stored.slice(-50);
      localStorage.setItem('carDestroyer_feedback', JSON.stringify(recent));
    } catch (error) {
      console.warn('Could not save feedback to localStorage:', error);
    }
  }

  getFeedbackByCategory(category) {
    return this.feedback.filter(f => f.category === category);
  }

  getAllFeedback() {
    return this.feedback;
  }

  markFeedbackProcessed(feedbackId) {
    const feedback = this.feedback.find(f => f.id === feedbackId);
    if (feedback) {
      feedback.status = 'processed';
      feedback.processedAt = new Date().toISOString();
    }
  }
}

// Quality Assurance and Testing
export class QualityAssurance {
  constructor() {
    this.tests = [];
    this.issues = [];
    this.setupAutomatedTests();
  }

  setupAutomatedTests() {
    // Test viewport compatibility
    this.addTest('viewport_compatibility', () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      
      return {
        passed: width >= 320 && height >= 568,
        message: width < 320 ? 'Screen too narrow' : height < 568 ? 'Screen too short' : 'Viewport compatible',
        data: { width, height }
      };
    });

    // Test performance
    this.addTest('performance_check', () => {
      const start = performance.now();
      // Simulate work
      for (let i = 0; i < 10000; i++) {
        Math.random();
      }
      const time = performance.now() - start;
      
      return {
        passed: time < 10,
        message: time < 10 ? 'Performance good' : 'Performance may be slow',
        data: { executionTime: time }
      };
    });

    // Test local storage
    this.addTest('local_storage', () => {
      try {
        const testKey = 'carDestroyer_test';
        localStorage.setItem(testKey, 'test');
        const value = localStorage.getItem(testKey);
        localStorage.removeItem(testKey);
        
        return {
          passed: value === 'test',
          message: value === 'test' ? 'Local storage working' : 'Local storage failed',
          data: { available: true }
        };
      } catch (error) {
        return {
          passed: false,
          message: 'Local storage not available',
          data: { error: error.message }
        };
      }
    });

    // Test touch support
    this.addTest('touch_support', () => {
      const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      
      return {
        passed: true, // Touch is optional
        message: hasTouch ? 'Touch supported' : 'Touch not available',
        data: { 
          touchSupported: hasTouch,
          maxTouchPoints: navigator.maxTouchPoints || 0
        }
      };
    });

    // Test audio support
    this.addTest('audio_support', () => {
      const audioContext = window.AudioContext || window.webkitAudioContext;
      const hasAudio = !!audioContext;
      
      return {
        passed: hasAudio,
        message: hasAudio ? 'Audio supported' : 'Audio not supported',
        data: { audioContextAvailable: hasAudio }
      };
    });
  }

  addTest(name, testFunction) {
    this.tests.push({
      name,
      testFunction,
      lastRun: null,
      lastResult: null
    });
  }

  runTest(testName) {
    const test = this.tests.find(t => t.name === testName);
    if (!test) {
      throw new Error(`Test '${testName}' not found`);
    }

    try {
      const result = test.testFunction();
      test.lastRun = new Date().toISOString();
      test.lastResult = result;
      
      if (!result.passed) {
        this.reportIssue(testName, result.message, result.data);
      }
      
      return result;
    } catch (error) {
      const errorResult = {
        passed: false,
        message: `Test failed with error: ${error.message}`,
        data: { error: error.toString() }
      };
      
      test.lastRun = new Date().toISOString();
      test.lastResult = errorResult;
      
      this.reportIssue(testName, errorResult.message, errorResult.data);
      
      return errorResult;
    }
  }

  runAllTests() {
    const results = {};
    
    this.tests.forEach(test => {
      results[test.name] = this.runTest(test.name);
    });
    
    return results;
  }

  reportIssue(category, description, data = {}) {
    const issue = {
      id: `issue_${Date.now()}_${Math.random().toString(36).slice(2)}`,
      category,
      description,
      data,
      timestamp: new Date().toISOString(),
      severity: this.calculateSeverity(category, data),
      status: 'open'
    };

    this.issues.push(issue);
    
    // Log critical issues
    if (issue.severity === 'critical') {
      console.error('Critical issue detected:', issue);
    }
    
    return issue.id;
  }

  calculateSeverity(category, data) {
    // Define severity based on category and data
    if (category === 'local_storage' && !data.available) {
      return 'high';
    }
    
    if (category === 'performance_check' && data.executionTime > 50) {
      return 'high';
    }
    
    if (category === 'viewport_compatibility') {
      return 'medium';
    }
    
    return 'low';
  }

  getHealthReport() {
    const testResults = this.runAllTests();
    const totalTests = Object.keys(testResults).length;
    const passedTests = Object.values(testResults).filter(r => r.passed).length;
    
    const openIssues = this.issues.filter(i => i.status === 'open');
    const criticalIssues = openIssues.filter(i => i.severity === 'critical');
    const highIssues = openIssues.filter(i => i.severity === 'high');
    
    return {
      overall: passedTests === totalTests ? 'healthy' : 'needs_attention',
      tests: {
        total: totalTests,
        passed: passedTests,
        failed: totalTests - passedTests,
        results: testResults
      },
      issues: {
        total: openIssues.length,
        critical: criticalIssues.length,
        high: highIssues.length,
        medium: openIssues.filter(i => i.severity === 'medium').length,
        low: openIssues.filter(i => i.severity === 'low').length
      },
      recommendations: this.generateRecommendations(testResults, openIssues)
    };
  }

  generateRecommendations(testResults, issues) {
    const recommendations = [];
    
    // Check failed tests
    Object.entries(testResults).forEach(([testName, result]) => {
      if (!result.passed) {
        switch (testName) {
          case 'performance_check':
            recommendations.push('Consider reducing visual effects or animations');
            break;
          case 'local_storage':
            recommendations.push('Implement fallback for users without local storage');
            break;
          case 'viewport_compatibility':
            recommendations.push('Add responsive design for smaller screens');
            break;
        }
      }
    });
    
    // Check high-severity issues
    const highSeverityIssues = issues.filter(i => i.severity === 'high' || i.severity === 'critical');
    if (highSeverityIssues.length > 0) {
      recommendations.push('Address high-priority issues for better user experience');
    }
    
    return recommendations;
  }
}

// Feature Flag System
export class FeatureFlags {
  constructor() {
    this.flags = {
      // Visual features
      advancedParticles: true,
      holographicEffects: true,
      auroraBackground: true,
      
      // Audio features
      proceduralMusic: true,
      soundEffects: true,
      
      // Performance features
      performanceMonitoring: true,
      memoryOptimization: true,
      
      // Accessibility features
      screenReader: true,
      keyboardNavigation: true,
      highContrast: true,
      
      // Experimental features
      betaFeatures: false,
      debugMode: false
    };
    
    this.loadFlags();
  }

  loadFlags() {
    try {
      const stored = JSON.parse(localStorage.getItem('carDestroyer_featureFlags') || '{}');
      this.flags = { ...this.flags, ...stored };
    } catch (error) {
      console.warn('Could not load feature flags:', error);
    }
  }

  saveFlags() {
    try {
      localStorage.setItem('carDestroyer_featureFlags', JSON.stringify(this.flags));
    } catch (error) {
      console.warn('Could not save feature flags:', error);
    }
  }

  isEnabled(flagName) {
    return this.flags[flagName] === true;
  }

  enable(flagName) {
    this.flags[flagName] = true;
    this.saveFlags();
  }

  disable(flagName) {
    this.flags[flagName] = false;
    this.saveFlags();
  }

  toggle(flagName) {
    this.flags[flagName] = !this.flags[flagName];
    this.saveFlags();
    return this.flags[flagName];
  }

  getAllFlags() {
    return { ...this.flags };
  }

  resetToDefaults() {
    this.flags = {
      advancedParticles: true,
      holographicEffects: true,
      auroraBackground: true,
      proceduralMusic: true,
      soundEffects: true,
      performanceMonitoring: true,
      memoryOptimization: true,
      screenReader: true,
      keyboardNavigation: true,
      highContrast: true,
      betaFeatures: false,
      debugMode: false
    };
    this.saveFlags();
  }
}

// Global instances
export const gameAnalytics = new GameAnalytics();
export const feedbackManager = new FeedbackManager();
export const qualityAssurance = new QualityAssurance();
export const featureFlags = new FeatureFlags();

export default {
  GameAnalytics,
  FeedbackManager,
  QualityAssurance,
  FeatureFlags,
  gameAnalytics,
  feedbackManager,
  qualityAssurance,
  featureFlags
}; 
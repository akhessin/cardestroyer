// Accessibility Manager
class AccessibilityManager {
  constructor() {
    this.observers = [];
    this.preferences = this.loadPreferences();
  }

  loadPreferences() {
    try {
      const saved = localStorage.getItem('accessibilityPreferences');
      return saved ? JSON.parse(saved) : this.getDefaultPreferences();
    } catch {
      return this.getDefaultPreferences();
    }
  }

  getDefaultPreferences() {
    return {
      reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      highContrast: window.matchMedia('(prefers-contrast: high)').matches,
      fontSize: 'medium',
      soundEnabled: true,
      screenReaderMode: false
    };
  }

  getPreferences() {
    return { ...this.preferences };
  }

  updatePreference(key, value) {
    this.preferences[key] = value;
    this.savePreferences();
    this.notifyObservers();
  }

  savePreferences() {
    try {
      localStorage.setItem('accessibilityPreferences', JSON.stringify(this.preferences));
    } catch (e) {
      console.error('Failed to save accessibility preferences:', e);
    }
  }

  addObserver(callback) {
    this.observers.push(callback);
  }

  removeObserver(callback) {
    this.observers = this.observers.filter(obs => obs !== callback);
  }

  notifyObservers() {
    this.observers.forEach(callback => callback(this.preferences));
  }
}

const accessibilityManager = new AccessibilityManager();
export default accessibilityManager;
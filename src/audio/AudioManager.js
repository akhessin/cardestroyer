// Audio Manager placeholder
class AudioManager {
  constructor() {
    this.enabled = true;
    this.volume = 1.0;
  }

  play(sound) {
    if (!this.enabled) return;
    // Placeholder for audio playback
  }

  setVolume(volume) {
    this.volume = Math.max(0, Math.min(1, volume));
  }

  setEnabled(enabled) {
    this.enabled = enabled;
  }
}

const audioManager = new AudioManager();
export default audioManager;
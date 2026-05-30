class PomodoroTimer {
  constructor() {
    // Default durations in minutes
    this.settings = {
      focus: 25,
      shortBreak: 5,
      longBreak: 15,
      longBreakInterval: 4, // every 4 focus sessions
    };

    this.mode = 'focus'; // focus | shortBreak | longBreak
    this.remainingSeconds = this.settings.focus * 60;
    this.totalSeconds = this.settings.focus * 60;
    this.running = false;
    this.paused = false;
    this.completed = false;
    this.sessionCount = 0;
    this.intervalId = null;

    this.onTick = null;    // callback(remainingSeconds, totalSeconds)
    this.onComplete = null; // callback(mode)
    this.onStateChange = null; // callback({running, paused, mode})
  }

  get remaining() { return this.remainingSeconds; }
  get total() { return this.totalSeconds; }
  get progress() { return 1 - (this.remainingSeconds / this.totalSeconds); }

  start() {
    if (this.running && !this.paused) return;
    if (this.completed) this.reset();

    this.running = true;
    this.paused = false;
    this._tick();
    this.intervalId = setInterval(() => this._tick(), 1000);
    this._notifyState();
  }

  pause() {
    if (!this.running || this.paused) return;
    this.paused = true;
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this._notifyState();
  }

  resume() {
    if (!this.paused) return;
    this.start();
  }

  toggle() {
    if (this.running && !this.paused) {
      this.pause();
    } else {
      this.start();
    }
  }

  reset() {
    this.running = false;
    this.paused = false;
    this.completed = false;
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this._setModeTime();
    this._notifyState();
  }

  skip() {
    this._complete();
  }

  setMode(mode) {
    if (mode === this.mode && this.running) return;
    this.running = false;
    this.paused = false;
    this.completed = false;
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.mode = mode;
    this._setModeTime();
    this._notifyState();
  }

  _setModeTime() {
    switch (this.mode) {
      case 'focus':
        this.totalSeconds = this.settings.focus * 60;
        break;
      case 'shortBreak':
        this.totalSeconds = this.settings.shortBreak * 60;
        break;
      case 'longBreak':
        this.totalSeconds = this.settings.longBreak * 60;
        break;
    }
    this.remainingSeconds = this.totalSeconds;
    if (this.onTick) this.onTick(this.remainingSeconds, this.totalSeconds);
  }

  _tick() {
    if (this.remainingSeconds <= 0) {
      this._complete();
      return;
    }
    this.remainingSeconds--;
    if (this.onTick) this.onTick(this.remainingSeconds, this.totalSeconds);
  }

  _complete() {
    this.running = false;
    this.paused = false;
    this.completed = true;
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    if (this.mode === 'focus') {
      this.sessionCount++;
    }

    if (this.onComplete) this.onComplete(this.mode);
    this._notifyState();
  }

  _notifyState() {
    if (this.onStateChange) {
      this.onStateChange({
        running: this.running,
        paused: this.paused,
        mode: this.mode,
        completed: this.completed,
      });
    }
  }

  // Get the next mode after current one completes
  getNextMode() {
    if (this.mode === 'focus') {
      if (this.sessionCount > 0 && this.sessionCount % this.settings.longBreakInterval === 0) {
        return 'longBreak';
      }
      return 'shortBreak';
    }
    return 'focus';
  }

  updateSettings(newSettings) {
    Object.assign(this.settings, newSettings);
    if (!this.running) {
      this._setModeTime();
    }
  }
}

export default PomodoroTimer;

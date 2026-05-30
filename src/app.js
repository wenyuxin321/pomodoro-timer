import PomodoroTimer from './timer.js';

// DOM elements
const el = {
  time: document.getElementById('time'),
  modeLabel: document.getElementById('mode-label'),
  ring: document.getElementById('ring'),
  btnPlay: document.getElementById('btn-play'),
  btnReset: document.getElementById('btn-reset'),
  btnSkip: document.getElementById('btn-skip'),
  btnPin: document.getElementById('btn-pin'),
  btnMin: document.getElementById('btn-min'),
  btnClose: document.getElementById('btn-close'),
  btnSettings: document.getElementById('btn-settings'),
  btnCloseSettings: document.getElementById('btn-close-settings'),
  btnSaveSettings: document.getElementById('btn-save-settings'),
  btnAlwaysTop: document.getElementById('btn-always-top'),
  sessions: document.getElementById('sessions'),
  sessionCount: document.querySelector('.session-count'),
  modeTabs: document.querySelectorAll('.mode-tab'),
  settingsPanel: document.getElementById('settings-panel'),
  settingsInputs: {
    focus: document.getElementById('set-focus'),
    short: document.getElementById('set-short'),
    long: document.getElementById('set-long'),
    interval: document.getElementById('set-interval'),
  },
};

// Audio context for notification sounds
let audioCtx = null;

function playBeep(freq = 800, duration = 0.15, type = 'sine') {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) { /* audio not available */ }
}

function playCompleteSound() {
  // Play a cheerful 3-note chime
  setTimeout(() => playBeep(523, 0.2), 0);     // C5
  setTimeout(() => playBeep(659, 0.2), 200);    // E5
  setTimeout(() => playBeep(784, 0.4), 400);    // G5
}

function playClickSound() {
  playBeep(600, 0.05, 'square');
}

// Timer
const timer = new PomodoroTimer();
const CIRCUMFERENCE = 2 * Math.PI * 100; // r=100 → 628.32

// Format seconds to MM:SS
function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// Update ring progress
function updateRing(remaining, total) {
  const progress = 1 - remaining / total;
  const offset = CIRCUMFERENCE * (1 - progress);
  el.ring.setAttribute('stroke-dashoffset', offset);
}

// Update play button appearance
function updatePlayButton() {
  const { running, paused, mode } = timer;
  el.btnPlay.classList.remove('break-btn', 'paused');

  if (mode !== 'focus') {
    el.btnPlay.classList.add('break-btn');
  }

  if (running && !paused) {
    el.btnPlay.textContent = '⏸';
    el.btnPlay.classList.add('paused');
  } else {
    el.btnPlay.textContent = '▶';
  }
}

// Update mode tabs
function updateModeTabs() {
  el.modeTabs.forEach(tab => {
    tab.classList.remove('active', 'break-active');
    if (tab.dataset.mode === timer.mode) {
      if (timer.mode === 'focus') {
        tab.classList.add('active');
      } else {
        tab.classList.add('break-active');
      }
    }
  });
}

// Update mode label
function updateModeLabel() {
  const labels = { focus: '专注', shortBreak: '短休', longBreak: '长休' };
  el.modeLabel.textContent = labels[timer.mode] || '';
}

// Update session dots
function updateSessions() {
  const dots = el.sessions.querySelectorAll('.tomato-dot');
  const count = timer.sessionCount % 4;
  dots.forEach((dot, i) => {
    dot.classList.toggle('done', i < count);
  });
  el.sessionCount.textContent = `${count}/4`;
}

// Update ring color
function updateRingColor() {
  el.ring.classList.toggle('break', timer.mode !== 'focus');
}

// Full UI update
function refreshUI() {
  el.time.textContent = formatTime(timer.remaining);
  updateRing(timer.remaining, timer.total);
  updatePlayButton();
  updateModeTabs();
  updateModeLabel();
  updateRingColor();
}

// Timer callbacks
timer.onTick = (remaining, total) => {
  el.time.textContent = formatTime(remaining);
  updateRing(remaining, total);
};

timer.onComplete = (mode) => {
  playCompleteSound();

  // Show notification
  const labels = { focus: '专注时间结束！休息一下吧 🎉', shortBreak: '短休结束，继续加油！💪', longBreak: '长休结束，准备专注！🚀' };
  if (window.electronAPI) {
    window.electronAPI.showNotification({
      title: '🍅 番茄时钟',
      body: labels[mode] || '时间到！',
    });
  }

  updateSessions();
  refreshUI();
};

timer.onStateChange = () => {
  refreshUI();
};

// === Event handlers ===

// Play/Pause
el.btnPlay.addEventListener('click', () => {
  playClickSound();
  timer.toggle();
});

// Reset
el.btnReset.addEventListener('click', () => {
  playClickSound();
  timer.reset();
});

// Skip
el.btnSkip.addEventListener('click', () => {
  playClickSound();
  timer.skip();
  updateSessions();
});

// Mode tabs
el.modeTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    playClickSound();
    timer.setMode(tab.dataset.mode);
  });
});

// Window controls
el.btnPin.addEventListener('click', () => {
  // Toggle always-on-top is handled by the always-top button
});

el.btnMin.addEventListener('click', () => {
  if (window.electronAPI) window.electronAPI.minimizeWindow();
});

el.btnClose.addEventListener('click', () => {
  if (window.electronAPI) window.electronAPI.closeWindow();
});

// Always on top toggle
let alwaysOnTop = true;
el.btnAlwaysTop.classList.add('active');
el.btnAlwaysTop.addEventListener('click', () => {
  alwaysOnTop = !alwaysOnTop;
  el.btnAlwaysTop.classList.toggle('active', alwaysOnTop);
  if (window.electronAPI) window.electronAPI.setAlwaysOnTop(alwaysOnTop);
});

// Settings
el.btnSettings.addEventListener('click', () => {
  el.settingsInputs.focus.value = timer.settings.focus;
  el.settingsInputs.short.value = timer.settings.shortBreak;
  el.settingsInputs.long.value = timer.settings.longBreak;
  el.settingsInputs.interval.value = timer.settings.longBreakInterval;
  el.settingsPanel.classList.add('show');
});

el.btnCloseSettings.addEventListener('click', () => {
  el.settingsPanel.classList.remove('show');
});

el.btnSaveSettings.addEventListener('click', () => {
  const newSettings = {
    focus: Math.max(1, Math.min(120, parseInt(el.settingsInputs.focus.value) || 25)),
    shortBreak: Math.max(1, Math.min(60, parseInt(el.settingsInputs.short.value) || 5)),
    longBreak: Math.max(1, Math.min(60, parseInt(el.settingsInputs.long.value) || 15)),
    longBreakInterval: Math.max(1, Math.min(10, parseInt(el.settingsInputs.interval.value) || 4)),
  };
  timer.updateSettings(newSettings);
  el.settingsPanel.classList.remove('show');
  refreshUI();
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return; // don't intercept input fields

  switch (e.code) {
    case 'Space':
      e.preventDefault();
      timer.toggle();
      break;
    case 'KeyR':
      if (e.ctrlKey) {
        e.preventDefault();
        timer.reset();
      }
      break;
    case 'KeyS':
      if (e.ctrlKey) {
        e.preventDefault();
        timer.skip();
      }
      break;
    case 'Digit1':
      timer.setMode('focus');
      break;
    case 'Digit2':
      timer.setMode('shortBreak');
      break;
    case 'Digit3':
      timer.setMode('longBreak');
      break;
  }
});

// Initial render
refreshUI();
updateSessions();

const preferenceKey = 'my-math-lab-grade1.sound.v1';
const notes = [
  { hz: 784, delay: 0, length: .095, peak: .065 },
  { hz: 1046.5, delay: .058, length: .142, peak: .082 },
];

let enabled = false;
try { enabled = globalThis.localStorage?.getItem(preferenceKey) === 'on'; } catch { /* Default silent. */ }
let context;
let generation = 0;

export function scheduleCorrectChime(audio) {
  const start = audio.currentTime + .008;
  for (const {hz, delay, length, peak} of notes) {
    const t = start + delay;
    const oscillator = audio.createOscillator();
    const volume = audio.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = hz;
    volume.gain.setValueAtTime(.0001,t);
    volume.gain.exponentialRampToValueAtTime(peak,t+.008);
    volume.gain.exponentialRampToValueAtTime(.0001,t+length);
    oscillator.connect(volume);
    volume.connect(audio.destination);
    oscillator.onended = () => { oscillator.disconnect(); volume.disconnect(); };
    oscillator.start(t);
    oscillator.stop(t+length);
  }
}

function output() {
  const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (Audio && (!context || context.state === 'closed')) context = new Audio();
  return context;
}

export function mountSoundToggle(button) {
  const repaint = () => {
    button.setAttribute('aria-pressed', String(enabled));
    button.textContent = enabled ? '♪ 音オン' : '♪ 音オフ';
  };
  repaint();
  button.addEventListener('click', () => {
    enabled = !enabled;
    generation++;
    repaint();
    try { globalThis.localStorage.setItem(preferenceKey,enabled?'on':'off'); } catch { /* This page still remembers the choice. */ }
    if (enabled) {
      // Unlock audio from the user's gesture without playing anything at toggle time.
      try {
        const audio = output();
        if (audio && audio.state !== 'running') void audio.resume().catch(()=>{});
      } catch { /* Sound never blocks practice. */ }
    }
  });
}

export function playCorrectChime() {
  if (!enabled) return;
  try {
    const audio = output();
    if (!audio) return;
    if (audio.state === 'running') {
      scheduleCorrectChime(audio);
      return;
    }
    const version = generation;
    const at = performance.now();
    // Also handles a restored ON preference on a fresh page; grading is a user gesture.
    void audio.resume().then(()=>{
      if (enabled && generation === version && audio.state === 'running' && performance.now()-at < 250) {
        scheduleCorrectChime(audio);
      }
    }).catch(()=>{});
  } catch { /* Sound never blocks practice. */ }
}

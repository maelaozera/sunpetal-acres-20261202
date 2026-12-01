// All of Sunpetal Acres' sound, synthesised with WebAudio: no audio files, no
// network, just short oscillator and noise blips. The context is created on the
// first user gesture, so the page stays silent until the player interacts.

/** Note frequencies (Hz) for the little chimes. */
const NOTES = {
  plant: [392, 523],
  water: [300, 240],
  harvest: [523, 659, 784],
  coin: [880, 1174],
  day: [330, 415, 494],
  error: [160],
  pest: [220, 180],
};

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      return null;
    }
    return context;
  }

  function tone(frequency, startAt, duration, type, gainValue) {
    const audio = ensure();
    if (!audio || muted) return;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, audio.currentTime + startAt);
    gain.gain.exponentialRampToValueAtTime(gainValue, audio.currentTime + startAt + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + startAt + duration);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start(audio.currentTime + startAt);
    oscillator.stop(audio.currentTime + startAt + duration + 0.05);
  }

  function noise(startAt, duration) {
    const audio = ensure();
    if (!audio || muted) return;
    const length = Math.floor(audio.sampleRate * duration);
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) {
      data[index] = (Math.random() * 2 - 1) * (1 - index / length);
    }
    const source = audio.createBufferSource();
    source.buffer = buffer;
    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1200;
    const gain = audio.createGain();
    gain.gain.value = 0.12;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);
    source.start(audio.currentTime + startAt);
  }

  return {
    /** Call from any user gesture so the browser lets sound start. */
    unlock() {
      const audio = ensure();
      if (audio && audio.state === 'suspended') audio.resume().catch(() => {});
    },
    setMuted(value) {
      muted = value;
    },
    isMuted() {
      return muted;
    },
    /** Play one of the named effects: plant, water, harvest, coin, day, error, pest. */
    play(name) {
      const notes = NOTES[name];
      if (!notes) return;
      if (name === 'water') {
        noise(0, 0.35);
        tone(notes[0], 0, 0.18, 'sine', 0.08);
        tone(notes[1], 0.12, 0.2, 'sine', 0.08);
        return;
      }
      notes.forEach((frequency, index) => {
        tone(frequency, index * 0.09, 0.22, name === 'coin' ? 'triangle' : 'sine', 0.12);
      });
    },
  };
}

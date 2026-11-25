let audioContext = null;

function getAudioContextConstructor() {
  if (typeof window === "undefined") {
    return null;
  }

  return window.AudioContext || window.webkitAudioContext || null;
}

export function primeAudio() {
  const AudioContextConstructor = getAudioContextConstructor();
  if (!AudioContextConstructor) {
    return null;
  }

  if (!audioContext) {
    audioContext = new AudioContextConstructor();
  }

  if (audioContext.state === "suspended") {
    audioContext.resume().catch(() => {});
  }

  return audioContext;
}

export async function playSoftChime({ volume = 0.12 } = {}) {
  const context = primeAudio();
  if (!context) {
    return false;
  }

  try {
    await context.resume();
  } catch {
    return false;
  }

  const startAt = context.currentTime + 0.03;
  const master = context.createGain();
  const volumeValue = Math.min(0.25, Math.max(0.02, volume));

  master.gain.setValueAtTime(0.0001, startAt);
  master.gain.exponentialRampToValueAtTime(volumeValue, startAt + 0.12);
  master.gain.exponentialRampToValueAtTime(0.0001, startAt + 3.1);
  master.connect(context.destination);

  const frequencies = [523.25, 659.25, 783.99];

  frequencies.forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    const noteGain = context.createGain();
    const noteStart = startAt + index * 0.18;
    const noteEnd = noteStart + 2.25;

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, noteStart);
    oscillator.detune.setValueAtTime(index * 2, noteStart);

    noteGain.gain.setValueAtTime(0.0001, noteStart);
    noteGain.gain.exponentialRampToValueAtTime(0.38, noteStart + 0.045);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, noteEnd);

    oscillator.connect(noteGain);
    noteGain.connect(master);
    oscillator.start(noteStart);
    oscillator.stop(noteEnd + 0.05);
  });

  window.setTimeout(() => {
    master.disconnect();
  }, 3400);

  return true;
}

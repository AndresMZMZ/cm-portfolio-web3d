const AUDIO_TRACKS = Object.freeze({
  ambientMusic: { file: "music-ambient.mp3", loop: true, volume: 0.28 },
  ocean: { file: "sea-loop.mp3", loop: true, volume: 0.2 },
  rain: { file: "rain-loop.mp3", loop: true, volume: 0.18 },
  vortex: { file: "vortex-loop.mp3", loop: true, volume: 0.3 },
  barrier: { file: "barrier-crystal.mp3", volume: 0.45 },
  cannon: { file: "cannon-1.mp3", volume: 0.5 },
  islandHit: { file: "island-hit.mp3", volume: 0.45 },
  portalExit: { file: "portal-exit.mp3", volume: 0.5 },
  splash: { file: "splash.mp3", volume: 0.35 },
  thunder: { file: "thunder-1.mp3", volume: 0.4 },
  windGust: { file: "wind-gusts.mp3", volume: 0.25 },
});

const tracks = new Map();
const loops = new Map();
const activeEffects = new Map();
let initialized = false;
let started = false;
let preferences = {
  enabled: false,
  weatherEnabled: false,
  teleporting: false,
  masterVolume: 0.7,
};

function applyMasterVolume() {
  for (const [key, track] of tracks) {
    track.volume = AUDIO_TRACKS[key].volume * preferences.masterVolume;
  }
  for (const [effect, key] of activeEffects) {
    effect.volume = AUDIO_TRACKS[key].volume * preferences.masterVolume;
  }
}

function reportPlaybackError(key, error) {
  if (error?.name !== "AbortError") {
    console.error(`No se pudo reproducir el audio "${key}".`, error);
  }
}

function play(track, key) {
  try {
    const result = track.play();
    result?.catch((error) => reportPlaybackError(key, error));
  } catch (error) {
    reportPlaybackError(key, error);
  }
}

function syncLoops() {
  if (!initialized) return;

  const shouldPlay = {
    ambientMusic: true,
    ocean: true,
    rain: preferences.weatherEnabled,
    vortex: preferences.teleporting,
  };

  for (const [key, track] of loops) {
    if (started && preferences.enabled && shouldPlay[key]) {
      if (track.paused) play(track, key);
    } else if (!track.paused) {
      track.pause();
    }
  }
}

export function initializeAudio() {
  if (initialized || typeof window === "undefined" || !window.Audio) return;

  for (const [key, config] of Object.entries(AUDIO_TRACKS)) {
    const track = new window.Audio(`/audio/${config.file}`);
    track.loop = config.loop ?? false;
    track.preload = "none";
    track.volume = config.volume * preferences.masterVolume;
    tracks.set(key, track);
    if (config.loop) loops.set(key, track);
  }
  initialized = true;
  syncLoops();
}

export function startAudio() {
  started = true;
  syncLoops();
}

export function setAudioPreferences(nextPreferences) {
  preferences = { ...preferences, ...nextPreferences };
  if (initialized) applyMasterVolume();
  syncLoops();

  if (!preferences.enabled) {
    for (const track of activeEffects.keys()) track.pause();
    activeEffects.clear();
  }
}

export function playAudioEffect(key) {
  const config = AUDIO_TRACKS[key];
  if (!config || config.loop) {
    throw new Error(`El efecto de audio "${key}" no está configurado.`);
  }
  if (!initialized || !started || !preferences.enabled) return;

  const source = tracks.get(key);
  if (!source) throw new Error(`No se inicializó el audio "${key}".`);

  const effect = source.cloneNode();
  effect.volume = config.volume * preferences.masterVolume;
  activeEffects.set(effect, key);
  effect.addEventListener(
    "ended",
    () => activeEffects.delete(effect),
    { once: true },
  );
  play(effect, key);
}

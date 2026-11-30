// EMBERFALL — audio.js
// One job: tiny synthesized sound effects (WebAudio, no audio files).
// Silent until the first user gesture; every call is guarded so a missing
// AudioContext can never break the game.

export function createSfx() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (muted) return null;
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') void ctx.resume();
      return ctx;
    } catch {
      muted = true;
      return null;
    }
  }

  function tone(freq, dur, type, vol, slideTo) {
    const ac = ensure();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
      gain.gain.setValueAtTime(vol, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      osc.connect(gain).connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur);
    } catch { /* sound is decoration, never fatal */ }
  }

  // Unlock on the first click/keypress so later effects can play.
  window.addEventListener('pointerdown', ensure, { once: true });
  window.addEventListener('keydown', ensure, { once: true });

  return function sfx(name) {
    if (name === 'gather') tone(520, 0.09, 'triangle', 0.12, 760);
    else if (name === 'hit') tone(180, 0.12, 'square', 0.14, 90);
    else if (name === 'swing') tone(300, 0.08, 'sine', 0.06, 180);
    else if (name === 'kill') { tone(220, 0.15, 'sawtooth', 0.12, 60); tone(440, 0.2, 'triangle', 0.08, 660); }
    else if (name === 'build') { tone(330, 0.1, 'triangle', 0.12); tone(495, 0.14, 'triangle', 0.1); }
    else if (name === 'eat') tone(600, 0.12, 'sine', 0.1, 880);
    else if (name === 'hurt') tone(140, 0.25, 'sawtooth', 0.16, 70);
    else if (name === 'night') tone(98, 0.7, 'sine', 0.12, 65);
    else if (name === 'dawn') { tone(392, 0.3, 'triangle', 0.1); tone(523, 0.4, 'triangle', 0.1); }
  };
}

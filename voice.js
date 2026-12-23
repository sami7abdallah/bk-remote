// BK's own voice on the phone. The PC makes it with ElevenLabs and sends it sentence by sentence; here it is played in order.
// There is no second voice: when the sound does not come, failed() is called and the text stays on the screen.
let sound = null;
export const ready = () => { try { sound ??= new AudioContext(); if (sound.state === 'suspended') sound.resume().catch(() => {}); } catch {} return sound; };
// With hold, the sound is collected but nothing is heard before release().
export function player({ q, hold = false, patience = 12000, level = () => {}, started = () => {}, ended = () => {}, failed = () => {} }) {
  const parts = new Map(); let at = 0, src = null, beat = null, wait = null, over = false, begun = false, last = Infinity, missing = Infinity, held = hold;
  const quiet = () => { clearInterval(beat); level(0); };
  const end = ok => { if (over) return; over = true; clearTimeout(wait); quiet(); ended(); if (!ok) failed(); };
  const later = ms => { clearTimeout(wait); wait = setTimeout(() => { if (!src) end(false); }, ms); };
  async function next() {
    if (over || src || held) return; if (at > last) return end(true); if (at >= missing) return end(false);
    const p = parts.get(at); if (!p || p.got < p.n) return begun && later(15000);
    src = {}; clearTimeout(wait); parts.delete(at++);
    try {
      const all = p.bits.map(b => Uint8Array.from(atob(b), c => c.charCodeAt(0))), one = new Uint8Array(all.reduce((n, b) => n + b.length, 0)); let o = 0; for (const b of all) { one.set(b, o); o += b.length; }
      const heard = await sound.decodeAudioData(one.buffer); if (over) return;
      const eye = sound.createAnalyser(), wave = new Uint8Array(eye.fftSize = 512); src = sound.createBufferSource(); src.buffer = heard; src.connect(eye); eye.connect(sound.destination); src.onended = () => { quiet(); src = null; next(); };
      if (!begun) { begun = true; started(); } src.start(); clearInterval(beat); beat = setInterval(() => { eye.getByteTimeDomainData(wave); level(Math.min(1, Math.max(...wave.map(v => Math.abs(v - 128))) / 70)); }, 60);
    } catch { src = null; begun ? next() : end(false); }
  }
  if (!held) later(patience);
  return {
    q, stop() { if (over) return false; end(true); try { src?.stop?.(); } catch {} return true; },
    release() { if (!held || over) return; held = false; later(patience); next(); },
    add(m) { if (over) return; if (m.rest) missing = m.i; else { const p = parts.get(m.i) || { n: m.n, got: 0, bits: [] }; if (p.bits[m.k] === undefined) { p.bits[m.k] = m.d; p.got++; } parts.set(m.i, p); if (m.last) last = m.i; } next(); },
  };
}

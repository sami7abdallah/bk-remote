// Encrypted line between the phone and the PC. The relay only ever sees scrambled text and random channel names.
// Runs unchanged in the browser and in Node.
const enc = new TextEncoder(), dec = new TextDecoder(), PIECE = 6000, FRESH = 5 * 60e3;
export const b64 = u8 => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
export const importSecret = bytes => crypto.subtle.importKey('raw', bytes, 'HKDF', false, ['deriveKey', 'deriveBits']);

// Two public MQTT relays are used at the same time, so one may fail. Repeats are dropped by the receiver.
export const RELAYS = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'];
const mstr = t => { const b = enc.encode(t); return [b.length >> 8, b.length & 255, ...b]; };
function packet(type, ...chunks) {
  const body = chunks.flatMap(c => [...c]), size = []; let n = body.length;
  do { let b = n % 128; n = n >> 7; size.push(n ? b | 128 : b); } while (n);
  return new Uint8Array([type, ...size, ...body]);
}
// One relay connection that repairs itself. Subscribes to `topic`; gives { publish, ready, close }.
function wire(url, topic, onText, onReady) {
  let ws, ready = false, closed = false, delay = 1000, beat, heard = 0, buf = new Uint8Array(0), retry;
  const eat = data => {
    heard = Date.now(); const all = new Uint8Array(buf.length + data.length); all.set(buf); all.set(data, buf.length); buf = all;
    for (;;) {
      let len = 0, shift = 0, at = 1, b; do { if (at >= buf.length || at > 4) return; b = buf[at++]; len |= (b & 127) << shift; shift += 7; } while (b & 128);
      if (len > 200000) return ws.close(); if (buf.length < at + len) return;
      const type = buf[0], p = buf.slice(at, at + len); buf = buf.slice(at + len);
      if (type === 0x20) { if (p[1]) return ws.close(); ws.send(packet(0x82, [0, 1], mstr(topic), [0])); }
      else if (type === 0x90) { ready = true; delay = 1000; onReady(); }
      else if (type >> 4 === 3) { const n = p[0] * 256 + p[1]; onText(dec.decode(p.slice(2 + n + (type & 6 ? 2 : 0)))); }
    }
  };
  const open = () => {
    if (closed) return; buf = new Uint8Array(0); heard = Date.now(); const me = ws = new WebSocket(url, 'mqtt'); me.binaryType = 'arraybuffer';
    me.onopen = () => me.send(packet(0x10, mstr('MQTT'), [4, 2, 0, 60], mstr('bk' + b64(crypto.getRandomValues(new Uint8Array(12))).replace(/[-_]/g, 'x'))));
    me.onmessage = e => { if (me === ws) eat(new Uint8Array(e.data)); };
    clearInterval(beat); beat = setInterval(() => { if (Date.now() - heard > 50000) return gone(); if (ready) me.send(packet(0xC0)); }, 20000);
    let over = false; const gone = () => { if (over) return; over = true; ready = false; clearInterval(beat); try { me.close(); } catch {} if (!closed) { retry = setTimeout(open, delay); delay = Math.min(60000, delay * 2); } };
    me.onclose = me.onerror = gone;
  };
  open();
  return { publish: (to, text) => { if (!ready) return false; ws.send(packet(0x30, mstr(to), enc.encode(text))); return true; }, ready: () => ready, close: () => { closed = true; clearTimeout(retry); clearInterval(beat); try { ws.close(); } catch {} } };
}

export async function makeLink(master, side, relays = RELAYS) {
  const hk = info => ({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('bk-remote-v1'), info: enc.encode(info) });
  const key = dir => crypto.subtle.deriveKey(hk('key ' + dir), master, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const topic = async dir => 'bk' + [...new Uint8Array(await crypto.subtle.deriveBits(hk('topic ' + dir), master, 160))].map(b => b.toString(16).padStart(2, '0')).join('');
  const out = side === 'phone' ? 'to-pc' : 'to-phone', inn = side === 'phone' ? 'to-phone' : 'to-pc';
  const [kOut, kIn, tOut, tIn] = await Promise.all([key(out), key(inn), topic(out), topic(inn)]);
  const seen = new Map(), partial = new Map();

  async function seal(frame) {
    const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(tOut) }, kOut, enc.encode(JSON.stringify(frame))));
    const all = new Uint8Array(12 + ct.length); all.set(iv); all.set(ct, 12); return b64(all);
  }
  async function send(message) {
    const text = JSON.stringify(message), m = b64(crypto.getRandomValues(new Uint8Array(9))), n = Math.ceil(text.length / PIECE);
    if (n > 12) throw new Error('Message too long.');
    for (let w = 0; w < 80 && !wires.some(x => x.ready()); w++) await new Promise(r => setTimeout(r, 100));
    for (let i = 0; i < n; i++) {
      const sealed = await seal({ t: Date.now(), m, i, n, p: text.slice(i * PIECE, (i + 1) * PIECE) });
      if (!wires.map(x => x.publish(tOut, sealed)).some(Boolean)) throw Object.assign(new Error('No relay can be reached.'), { code: 'OFFLINE' });
    }
  }
  // Returns the message once complete. Anything forged, old or repeated gives null.
  async function open(sealed) {
    let f;
    try { const u = unb64(sealed); f = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12), additionalData: enc.encode(tIn) }, kIn, u.slice(12)))); } catch { return null; }
    const now = Date.now(), id = f.m + '/' + f.i;
    for (const [k, t] of seen) if (now - t > 2 * FRESH) seen.delete(k);
    if (seen.has(id) || !(f.n >= 1 && f.n <= 12 && f.i >= 0 && f.i < f.n)) return null;
    seen.set(id, now);
    if (Math.abs(now - f.t) > FRESH) return { op: 'stale' };
    const p = partial.get(f.m) || { got: 0, bits: [], at: now }; p.bits[f.i] = f.p; p.got++; partial.set(f.m, p);
    for (const [k, v] of partial) if (now - v.at > 60e3) partial.delete(k);
    if (p.got < f.n) return null;
    partial.delete(f.m); return JSON.parse(p.bits.join(''));
  }
  // Starts listening. onMessage gets each new message, onReady runs once when the first relay is connected.
  let wires = [];
  function listen(onMessage, onReady = () => {}) {
    let told = false; const first = () => { if (!told) { told = true; onReady(); } };
    let order = Promise.resolve(); const text = x => { order = order.then(() => open(x)).then(m => { if (m) return onMessage(m); }).catch(() => {}); };
    wires = relays.map(u => wire(u, tIn, text, first));
  }
  return { send, open, seal, listen, close: () => { wires.forEach(w => w.close()); wires = []; }, alive: () => wires.some(w => w.ready()), topics: [tOut, tIn] };
}

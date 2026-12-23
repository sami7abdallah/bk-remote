import { mountGhost } from './ghost.js';
import { makeLink, importSecret, unb64 } from './link.js';
const app = window.BKApp, voiceOut = window.speechSynthesis; // BKApp exists only inside the Android app
let bkSays = null;
const buzz = ms => app ? app.buzz(ms) : navigator.vibrate?.(ms), hush = () => { bkSays?.stop(); app ? app.hush() : voiceOut?.cancel(); };
const $ = s => document.querySelector(s);
const AR = { 'Show BK\'s calls on the full screen': 'اعرض مكالمات BK على الشاشة كاملة', 'BK closed by itself last time. Send a picture of this:': 'أُغلق BK من تلقاء نفسه في المرة الماضية. أرسل صورة لهذا:', 'Let BK ring like a call': 'اسمح لـ BK أن يرن كالمكالمة', 'Scan the code': 'امسح الكود', 'Close': 'إغلاق', 'On your PC, open BK, then Settings, Phone remote, Pair my phone. Then press the button here.': 'في جهازك افتح BK، ثم الإعدادات، «ريموت الجوال»، «اربط جوالي». بعدها اضغط الزر هنا.', 'Point the camera at the code on your PC': 'وجّه الكاميرا إلى الكود الموجود على جهازك', 'The camera is not allowed. Turn it on for BK in the phone settings.': 'الكاميرا غير مسموحة. فعّلها لـ BK من إعدادات الجوال.', 'The microphone is not allowed. Turn it on for BK in the phone settings.': 'المايك غير مسموح. فعّله لـ BK من إعدادات الجوال.', 'This phone has no speech service. Install or turn on the Google app, or type.': 'لا توجد خدمة كلام في هذا الجوال. ثبّت تطبيق Google أو فعّله، أو اكتب.', 'That is not a BK code.': 'هذا ليس كود BK.', 'This phone has no voice for this language.': 'لا يوجد صوت لهذه اللغة في هذا الجوال.', 'locked': 'مقفل', 'BK is awake. Your PC is locked: questions and calendar work, WhatsApp needs you to unlock it.': 'BK صاحي. شاشة جهازك مقفلة: الأسئلة والمواعيد تعمل، لكن الواتساب يحتاج أن تفتح القفل.', 'Wake BK': 'صحّي BK', 'Put BK to sleep': 'نوّم BK', 'BK is awake': 'BK صاحي', 'BK is asleep': 'BK نايم', 'Looking for your PC…': 'أبحث عن جهازك…', 'Your PC is not answering. It may be off or without internet.': 'جهازك لا يرد. ممكن يكون مغلقًا أو بدون إنترنت.', 'Waking BK…': 'أصحّي BK…', 'Thinking…': 'أفكر…', 'Still working…': 'ما زلت أعمل…', 'Listening…': 'أسمعك…', 'Ask BK anything': 'اسأل BK أي شيء', 'Talk': 'تكلم', 'Send': 'إرسال', 'Yes': 'نعم', 'No': 'لا', 'BK wants your OK': 'يحتاج BK موافقتك', 'On your PC, open BK, then Settings, Phone remote, and scan the code with this phone.': 'في جهازك افتح BK، ثم الإعدادات، «ريموت الجوال»، وامسح الكود بهذا الجوال.', 'Your phone\'s clock is wrong. Set it to automatic.': 'ساعة جوالك غير صحيحة. اجعلها تلقائية.', 'This browser cannot listen. Use Chrome, or type.': 'هذا المتصفح لا يسمع. استخدم Chrome أو اكتب.', 'I did not hear anything.': 'لم أسمع شيئًا.', 'I cannot reach the message relay. Try again in a moment.': 'لا أقدر أصل إلى وسيط الرسائل. حاول بعد قليل.', 'No internet on this phone.': 'لا يوجد إنترنت في هذا الجوال.', 'Quieter': 'اخفض الصوت', 'Louder': 'ارفع الصوت', 'Play or pause': 'تشغيل أو إيقاف', 'Mute': 'اكتم', 'Next': 'التالي', 'Command shortened here': 'الأمر مختصر هنا', 'New code saved. This phone is now paired.': 'تم الحفظ. تم ربط هذا الجوال.' };
let lang = localStorage.lang || (navigator.language.startsWith('ar') ? 'ar' : 'en');
const t = s => lang === 'ar' ? AR[s] || s : s;
const PATH = { mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3', stop: 'M7 7h10v10H7z', send: 'M5 12h14M13 6l6 6-6 6', down: 'M4 9v6h4l5 4V5L8 9zM17 12h5', up: 'M4 9v6h4l5 4V5L8 9zM17 12h5M19.500 9.500v5', mute: 'M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6', play: 'M5 5l8 7-8 7zM17 5v14M21 5v14', next: 'M5 5l10 7-10 7zM19 5v14' };
function icon(n) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'i'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', PATH[n]); s.append(p); return s; }
function el(tag, cls, ...kids) { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(Boolean)); return e; }
const line = (cls, text) => { const p = el('p', cls, text); p.dir = 'auto'; return p; };
const ghost = mountGhost($('#ghost')); let mood = 'asleep';
const show = (m, text = '') => { ghost.set(mood = m); $('#status').textContent = text; };
const say = n => { document.body.classList.add('busy'); $('#talk').append(n); n.scrollIntoView({ behavior: 'smooth', block: 'end' }); };

/* the pairing key sits in this phone's storage in a form scripts can use but never read back */
const db = () => new Promise((ok, no) => { const r = indexedDB.open('bk', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const store = async (mode, f) => { const d = await db(); return new Promise((ok, no) => { const r = f(d.transaction('k', mode).objectStore('k')); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
async function key() {
  const m = /^#k=([\w-]{43})$/.exec(location.hash);
  if (m) { history.replaceState(null, '', location.pathname); const k = await importSecret(unb64(m[1])); await store('readwrite', s => s.put(k, 'master')); $('#status').textContent = t('New code saved. This phone is now paired.'); navigator.storage?.persist?.(); }
  return store('readonly', s => s.get('master'));
}

let link = null, on = null, pending = null, timer = null, q = 0;
async function send(m, patience = 9000) {
  clearTimeout(timer);
  try { await link.send(m); if (patience) timer = setTimeout(() => { on = null; paint(); pending = null; show('asleep', t('Your PC is not answering. It may be off or without internet.')); }, patience); }
  catch (e) { pending = null; show(on ? 'idle' : 'asleep', ''); $('#status').textContent = t(!navigator.onLine ? 'No internet on this phone.' : 'I cannot reach the message relay. Try again in a moment.'); paint(); }
}
function got(m) {
  if (m.op === 'voice') return void (bkSays?.q === m.q && bkSays.add(m));
  if (m.op === 'push') return void app?.push?.(JSON.stringify(m.set));
  if (m.op === 'feel') return ghost.feel(['mad', 'shy'].includes(m.feel) ? m.feel : '');
  if (m.op === 'busy') { if (m.q === pending) { clearTimeout(timer); timer = setTimeout(() => { pending = null; show('idle', t('Your PC is not answering. It may be off or without internet.')); paint(); }, 150000); show('thinking', t('Still working…')); } return; }
  clearTimeout(timer); clearTimeout(hi);
  if (m.op === 'clock') { pending = null; show('idle', t('Your phone\'s clock is wrong. Set it to automatic.')); }
  if (m.op === 'state') { on = m.on; $('#pc').textContent = (m.pc || '') + (m.locked ? ' · ' + t('locked') : ''); $('#pc').title = ''; if (!pending) show(on ? 'idle' : 'asleep', t(!on ? 'BK is asleep' : m.locked ? 'BK is awake. Your PC is locked: questions and calendar work, WhatsApp needs you to unlock it.' : 'BK is awake')); if (m.woke) buzz(60); if (want) doWant(); signUp(); }
  if (m.op === 'confirm') confirmCard(m);
  if (m.op === 'reply') {
    if (m.q && m.q !== pending) return; $('#talk').replaceChildren(); /* only the answer to the current task stays */ pending = null; on = true; show('idle');
    for (const c of m.cards || []) { const b = el('div', 'card', el('h3', '', c.title), ...(c.lines || []).map(x => line('', x)), c.steps && el('ol', '', ...c.steps.map(x => el('li', '', x)))); b.dir = 'auto'; say(b); }
    say(line(m.error ? 'err' : 'bk', m.text)); if (!m.error) m.voiced && voice ? sayWithBK(m.q, m.text) : speak(m.text);
  }
  paint();
}
function confirmCard(m) {
  const acts = el('div', 'acts'), a = ok => { acts.replaceChildren(t(ok ? 'Yes' : 'No')); show('thinking', t('Thinking…')); send({ op: 'confirm', id: m.id, ok }, 100000); };
  for (const [ok, label] of [[true, 'Yes'], [false, 'No']]) { const b = el('button', 'pill' + (ok ? ' full' : ''), t(label)); b.onclick = () => a(ok); acts.append(b); }
  const pre = el('pre', '', m.detail + (m.cut ? '…' : '')); pre.dir = 'auto'; say(el('div', 'card', el('h3', '', t('BK wants your OK')), line('', m.title), m.detail && pre, m.cut && line('', t('Command shortened here')), acts)); show('listening', t('BK wants your OK')); buzz(180);
}
let voice = localStorage.quiet !== '1';
// BK's own voice, made on the PC. It arrives sentence by sentence and is played in order. If it does not come, the phone's voice takes over.
let sound = null;
const ready = () => { try { sound ??= new AudioContext(); if (sound.state === 'suspended') sound.resume().catch(() => {}); } catch {} return sound; };
function sayWithBK(q, text) {
  hush(); if (!ready()) return speak(text);
  const parts = new Map(); let at = 0, src = null, beat = null, wait = null, over = false, started = false, last = Infinity, rest = null;
  const quiet = () => { clearInterval(beat); ghost.level(0); }, end = () => { if (over) return; over = true; clearTimeout(wait); quiet(); if (bkSays === me) bkSays = null; if (mood === 'speaking') show('idle'); };
  const later = ms => { clearTimeout(wait); wait = setTimeout(() => { if (over || src) return; const mine = !started; end(); if (mine) speak(text); }, ms); };
  const next = async () => {
    if (over || src) return; if (at > last) return end();
    if (rest && at >= rest.i) { const r = rest.text; end(); return speak(r); }
    const p = parts.get(at); if (!p || p.got < p.n) return later(started ? 15000 : 12000);
    src = {}; clearTimeout(wait); parts.delete(at++);
    try {
      const all = p.bits.map(b => Uint8Array.from(atob(b), c => c.charCodeAt(0))), one = new Uint8Array(all.reduce((n, b) => n + b.length, 0)); let o = 0; for (const b of all) { one.set(b, o); o += b.length; }
      const heard = await sound.decodeAudioData(one.buffer); if (over) return;
      const eye = sound.createAnalyser(), wave = new Uint8Array(eye.fftSize = 512); src = sound.createBufferSource(); src.buffer = heard; src.connect(eye); eye.connect(sound.destination); src.onended = () => { quiet(); src = null; next(); };
      started = true; show('speaking'); src.start(); clearInterval(beat); beat = setInterval(() => { eye.getByteTimeDomainData(wave); ghost.level(Math.min(1, Math.max(...wave.map(v => Math.abs(v - 128))) / 70)); }, 60);
    } catch { src = null; if (!started) { end(); return speak(text); } next(); }
  };
  const me = bkSays = { q, stop: () => { if (over) return; end(); try { src?.stop?.(); } catch {} if (link) link.send({ op: 'hush' }).catch(() => {}); }, add: m => { if (over) return; if (m.rest) rest = { i: m.i, text: m.rest }; else { const p = parts.get(m.i) || { n: m.n, got: 0, bits: [] }; if (p.bits[m.k] === undefined) { p.bits[m.k] = m.d; p.got++; } parts.set(m.i, p); if (m.last) last = m.i; } next(); } };
  later(12000);
}
function speak(text) {
  hush(); if (!voice) return; const ar = /[\u0600-\u06ff]/.test(text); if (app) return app.speak(text, ar ? 'ar' : 'en-US'); if (!voiceOut) return; const u = new SpeechSynthesisUtterance(text); u.lang = ar ? 'ar' : 'en-US';
  const w = setInterval(() => ghost.level(Math.random() * .6), 110); u.onstart = () => show('speaking'); u.onend = u.onerror = () => { clearInterval(w); ghost.level(0); if (mood === 'speaking') show('idle'); }; voiceOut.speak(u);
}
function ask(text) { text = text.trim(); if (!text || pending || !link) return; hush(); ready(); $('#talk').replaceChildren(); pending = ++q + '-' + Date.now(); show('thinking', t('Thinking…')); paint(); send({ op: 'ask', text, q: pending, voice }, 20000); }
let ear = null, heard = '';
function heardAll(problem) {
  ear = null; ghost.level(0); $('#mic').classList.remove('on'); $('#mic').replaceChildren(icon('mic')); $('#text').value = '';
  !problem && heard.trim() ? ask(heard) : show(on ? 'idle' : 'asleep', t(problem || 'I did not hear anything.'));
}
function listen() {
  if (ear) return ear.stop(); if (pending || !link) return; hush(); heard = '';
  const language = lang === 'ar' ? 'ar-EG' : 'en-US', R = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (app) { ear = { stop: () => app.stopListening() }; app.listen(language); }
  else if (R) {
    ear = new R(); ear.lang = language; ear.interimResults = true;
    ear.onresult = e => { heard = [...e.results].map(r => r[0].transcript).join(''); $('#text').value = heard; }; ear.onend = () => heardAll(); ear.start();
  } else return show(mood, t('This browser cannot listen. Use Chrome, or type.'));
  $('#mic').classList.add('on'); $('#mic').replaceChildren(icon('stop')); show('listening', t('Listening…'));
}
// Calls from the Android app
window.bkHear = (kind, text) => { if (!ear) return; if (text) { heard = text; $('#text').value = text; } if (kind !== 'partial') heardAll({ denied: 'The microphone is not allowed. Turn it on for BK in the phone settings.', missing: 'This phone has no speech service. Install or turn on the Google app, or type.', network: 'No internet on this phone.' }[kind]); };
window.bkLevel = v => { if (ear) ghost.level(+v); };
let wave = null;
window.bkVoice = s => {
  clearInterval(wave); ghost.level(0); if (s === 'missing') return show(mood, t('This phone has no voice for this language.'));
  if (s === 'on') { show('speaking'); wave = setInterval(() => ghost.level(Math.random() * .6), 110); } else if (mood === 'speaking') show('idle');
};
// Notifications: the PC sends the settings, Android signs up, and the PC gets this phone's address.
let signed = false;
function signUp() { if (signed || !app?.push) return; signed = true; link.send({ op: 'push' }).catch(() => { signed = false; }); }
window.bkPush = token => {
  if (token) link?.send({ op: 'token', token }).catch(() => {}); else signed = false;
  if (token && !app.canRing()) { const b = el('button', 'pill', t('Let BK ring like a call')); b.onclick = () => { app.allowRing(); b.remove(); }; say(b); }
  if (token && app.canCover && !app.canCover()) { const b = el('button', 'pill', t('Show BK\'s calls on the full screen')); b.onclick = () => { app.allowCover(); b.remove(); }; say(b); }
};
// The user answered BK's call
function sayCall() {
  want = ''; const text = app.said(); if (!text) return; hush(); $('#talk').replaceChildren(); say(line('bk', text)); let n = 0;
  const go = () => { if (link && on) { const id = 'call' + Date.now(); sayWithBK(id, text); link.send({ op: 'say', q: id, text }).catch(() => {}); } else if (on === false || !link || ++n > 12) app.speak(text, /[\u0600-\u06ff]/.test(text) ? 'ar' : 'en-US'); else setTimeout(go, 400); };
  go();
}
let want = '';
window.bkAction = () => { want = app.action() || want; if (want === 'say') return sayCall(); if (link && on !== null) doWant(); };
function doWant() { const w = want; want = ''; if (w === 'wake') wake(); if (w === 'talk') on ? listen() : wake(); }
// Reads the pairing code with the camera, inside the app
async function scan() {
  let stream, stop = false; const video = el('video'), box = el('div', 'scan', video, line('', t('Point the camera at the code on your PC'))), close = el('button', 'pill full', t('Close'));
  const end = () => { stop = true; stream?.getTracks().forEach(x => x.stop()); box.remove(); }; close.onclick = end; box.append(close); video.muted = video.playsInline = true;
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } }); }
  catch { return show('asleep', t('The camera is not allowed. Turn it on for BK in the phone settings.')); }
  if (!window.jsQR) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'jsQR.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
  document.body.append(box); video.srcObject = stream; await video.play(); const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
  while (!stop) {
    await new Promise(r => setTimeout(r, 120)); const k = Math.min(1, 800 / Math.max(video.videoWidth, video.videoHeight, 1)); c.width = video.videoWidth * k; c.height = video.videoHeight * k; if (!c.width) continue;
    g.drawImage(video, 0, 0, c.width, c.height); const code = window.jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height); if (!code?.data) continue;
    const m = /#(k=[\w-]{43})$/.exec(code.data); if (!m) { box.children[1].textContent = t('That is not a BK code.'); continue; }
    end(); buzz(60); location.hash = m[1]; return;
  }
}
function paint() {
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'; $('#lang').textContent = lang === 'ar' ? 'English' : 'العربية';
  $('#wake').textContent = t(on ? 'Put BK to sleep' : 'Wake BK'); $('#wake').className = 'pill' + (on ? '' : ' full'); $('#wake').hidden = !link && !app; if (!link && app) { $('#wake').textContent = t('Scan the code'); $('#wake').className = 'pill full'; } $('footer').hidden = !link; $('#text').placeholder = t('Ask BK anything'); $('#text').ariaLabel = t('Ask BK anything');
  $('#mic').ariaLabel = t('Talk'); $('#send').ariaLabel = t('Send'); $('#send').disabled = !!pending; $('#ghost').ariaLabel = t(on ? 'Talk' : 'Wake BK');
  document.querySelectorAll('#keys button').forEach(b => { b.ariaLabel = t(b.dataset.l); });
}
const wake = () => { show('thinking', t('Waking BK…')); send({ op: 'wake' }, 25000); };
$('#lang').onclick = () => { lang = localStorage.lang = lang === 'ar' ? 'en' : 'ar'; paint(); if (!pending && on !== null) show(on ? 'idle' : 'asleep', t(on ? 'BK is awake' : 'BK is asleep')); };
$('#ghost').onclick = () => { if (link) on ? listen() : wake(); }; $('#wake').onclick = () => !link ? scan() : on ? send({ op: 'off' }) : wake();
$('#mic').append(icon('mic')); $('#send').append(icon('send')); $('#mic').onclick = listen; $('#ask').onsubmit = e => { e.preventDefault(); if (pending) return; const v = $('#text').value; $('#text').value = ''; ask(v); };
for (const [i, action, l, times] of [['down', 'volume_down', 'Quieter', 4], ['up', 'volume_up', 'Louder', 4], ['mute', 'mute', 'Mute', 1], ['play', 'play_pause', 'Play or pause', 1], ['next', 'next', 'Next', 1]]) { const b = el('button', '', icon(i)); b.dataset.l = l; b.onclick = () => { buzz(15); send({ op: 'media', action, times }, 0); }; $('#keys').append(b); }
// Right after pairing the PC needs a moment, so the first hello is repeated until it answers.
let hi = null;
function hello(left = 4) { clearTimeout(hi); if (pending || !link) return; send({ op: 'ping' }, left ? 0 : 6000); if (left) hi = setTimeout(hello, 2500, left - 1); }
async function connect() {
  const master = await key().catch(() => null); if (!master) { paint(); return show('asleep', t(app ? 'On your PC, open BK, then Settings, Phone remote, Pair my phone. Then press the button here.' : 'On your PC, open BK, then Settings, Phone remote, and scan the code with this phone.')); }
  link?.close(); link = await makeLink(master, 'phone'); show('thinking', t('Looking for your PC…')); paint();
  link.listen(m => { if (m.op !== 'stale') got(m); }, () => { if (!pending) hello(); });
}
addEventListener('online', () => { if (link && !pending) connect(); });
addEventListener('hashchange', () => location.reload());
document.addEventListener('visibilitychange', () => { if (link && !document.hidden && !pending && !link.alive()) connect(); });
if (!app && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
if (app) want = app.action();
connect(); if (want === 'say') sayCall();
const bug = app?.crash?.(); if (bug) { const b = line('err', t('BK closed by itself last time. Send a picture of this:') + '\n' + bug); b.dir = 'ltr'; b.style.cssText = 'white-space:pre-wrap;font-size:12px;overflow-wrap:anywhere;text-align:left'; say(b); }

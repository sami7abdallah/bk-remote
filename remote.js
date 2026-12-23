import { mountGhost } from './ghost.js';
import { makeLink, importSecret, unb64 } from './link.js';
const $ = s => document.querySelector(s);
const AR = { locked: 'مقفول بالقفل', 'BK is awake. Your PC is locked: questions and calendar work, WhatsApp needs you to unlock it.': 'BK صاحي. شاشة جهازك مقفولة: الأسئلة والمواعيد شغالة، لكن الواتساب محتاج تفتح القفل.', 'Wake BK': 'صحّي BK', 'Put BK to sleep': 'نوّم BK', 'BK is awake': 'BK صاحي', 'BK is asleep': 'BK نايم', 'Looking for your PC…': 'بفتش عن جهازك…', 'Your PC is not answering. It may be off or without internet.': 'جهازك ما برد. ممكن يكون مقفول أو من غير نت.', 'Waking BK…': 'بصحّي في BK…', 'Thinking…': 'بفكر…', 'Still working…': 'لسه شغال…', 'Listening…': 'سامعك…', 'Ask BK anything': 'اسأل BK أي حاجة', Talk: 'اتكلم', Send: 'رسّل', Yes: 'أيوه', No: 'لا', 'BK wants your OK': 'BK داير موافقتك', 'On your PC, open BK, then Settings, Phone remote, and scan the code with this phone.': 'في جهازك افتح BK، وبعد داك الإعدادات، «ريموت التلفون»، وصوّر الكود بالتلفون دا.', 'Your phone\'s clock is wrong. Set it to automatic.': 'ساعة تلفونك غلط. خليها أوتوماتيك.', 'This browser cannot listen. Use Chrome, or type.': 'المتصفح دا ما بيسمع. استخدم Chrome أو اكتب.', 'I did not hear anything.': 'ما سمعت حاجة.', 'I cannot reach the message relay. Try again in a moment.': 'ما قادر أوصل لوسيط الرسايل. جرّب بعد شوية.', 'No internet on this phone.': 'مافي نت في التلفون.', 'Quieter': 'نقّص الصوت', 'Louder': 'زيد الصوت', 'Play or pause': 'شغّل أو وقّف', 'Mute': 'اكتم', 'Next': 'التالي', 'Command shortened here': 'الأمر مختصر هنا', 'New code saved. This phone is now paired.': 'اتحفظ. التلفون دا اتربط.' };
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
  if (m.op === 'busy') { if (m.q === pending) { clearTimeout(timer); timer = setTimeout(() => { pending = null; show('idle', t('Your PC is not answering. It may be off or without internet.')); paint(); }, 150000); show('thinking', t('Still working…')); } return; }
  clearTimeout(timer);
  if (m.op === 'clock') { pending = null; show('idle', t('Your phone\'s clock is wrong. Set it to automatic.')); }
  if (m.op === 'state') { on = m.on; $('#pc').textContent = (m.pc || '') + (m.locked ? ' · ' + t('locked') : ''); $('#pc').title = ''; if (!pending) show(on ? 'idle' : 'asleep', t(!on ? 'BK is asleep' : m.locked ? 'BK is awake. Your PC is locked: questions and calendar work, WhatsApp needs you to unlock it.' : 'BK is awake')); if (m.woke) navigator.vibrate?.(60); }
  if (m.op === 'confirm') confirmCard(m);
  if (m.op === 'reply') {
    if (m.q && m.q !== pending) return; pending = null; on = true; show('idle');
    for (const c of m.cards || []) { const b = el('div', 'card', el('h3', '', c.title), ...(c.lines || []).map(x => line('', x)), c.steps && el('ol', '', ...c.steps.map(x => el('li', '', x)))); b.dir = 'auto'; say(b); }
    say(line(m.error ? 'err' : 'bk', m.text)); if (!m.error) speak(m.text);
  }
  paint();
}
function confirmCard(m) {
  const acts = el('div', 'acts'), a = ok => { acts.replaceChildren(t(ok ? 'Yes' : 'No')); show('thinking', t('Thinking…')); send({ op: 'confirm', id: m.id, ok }, 100000); };
  for (const [ok, label] of [[true, 'Yes'], [false, 'No']]) { const b = el('button', 'pill' + (ok ? ' full' : ''), t(label)); b.onclick = () => a(ok); acts.append(b); }
  const pre = el('pre', '', m.detail + (m.cut ? '…' : '')); pre.dir = 'auto'; say(el('div', 'card', el('h3', '', t('BK wants your OK')), line('', m.title), m.detail && pre, m.cut && line('', t('Command shortened here')), acts)); show('listening', t('BK wants your OK')); navigator.vibrate?.([60, 60, 60]);
}
let voice = localStorage.quiet !== '1';
function speak(text) {
  speechSynthesis.cancel(); if (!voice) return; const u = new SpeechSynthesisUtterance(text); u.lang = /[\u0600-\u06ff]/.test(text) ? 'ar' : 'en-US';
  const w = setInterval(() => ghost.level(Math.random() * .6), 110); u.onstart = () => show('speaking'); u.onend = u.onerror = () => { clearInterval(w); ghost.level(0); if (mood === 'speaking') show('idle'); }; speechSynthesis.speak(u);
}
function ask(text) { text = text.trim(); if (!text || pending || !link) return; speechSynthesis.cancel(); say(line('me', text)); pending = ++q + '-' + Date.now(); show('thinking', t('Thinking…')); paint(); send({ op: 'ask', text, q: pending }, 20000); }
let ear = null;
function listen() {
  if (ear) return ear.stop(); if (pending || !link) return; speechSynthesis.cancel();
  const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (!R) return show(mood, t('This browser cannot listen. Use Chrome, or type.'));
  let heard = ''; ear = new R(); ear.lang = lang === 'ar' ? 'ar-EG' : 'en-US'; ear.interimResults = true;
  ear.onresult = e => { heard = [...e.results].map(r => r[0].transcript).join(''); $('#text').value = heard; };
  ear.onend = () => { ear = null; $('#mic').classList.remove('on'); $('#mic').replaceChildren(icon('mic')); $('#text').value = ''; heard.trim() ? ask(heard) : show(on ? 'idle' : 'asleep', t('I did not hear anything.')); };
  ear.start(); $('#mic').classList.add('on'); $('#mic').replaceChildren(icon('stop')); show('listening', t('Listening…'));
}
function paint() {
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'; $('#lang').textContent = lang === 'ar' ? 'English' : 'العربية';
  $('#wake').textContent = t(on ? 'Put BK to sleep' : 'Wake BK'); $('#wake').className = 'pill' + (on ? '' : ' full'); $('#wake').hidden = !link; $('footer').hidden = !link; $('#text').placeholder = t('Ask BK anything'); $('#text').ariaLabel = t('Ask BK anything');
  $('#mic').ariaLabel = t('Talk'); $('#send').ariaLabel = t('Send'); $('#send').disabled = !!pending; $('#ghost').ariaLabel = t(on ? 'Talk' : 'Wake BK');
  document.querySelectorAll('#keys button').forEach(b => { b.ariaLabel = t(b.dataset.l); });
}
const wake = () => { show('thinking', t('Waking BK…')); send({ op: 'wake' }, 25000); };
$('#lang').onclick = () => { lang = localStorage.lang = lang === 'ar' ? 'en' : 'ar'; paint(); if (!pending && on !== null) show(on ? 'idle' : 'asleep', t(on ? 'BK is awake' : 'BK is asleep')); };
$('#ghost').onclick = () => { if (link) on ? listen() : wake(); }; $('#wake').onclick = () => on ? send({ op: 'off' }) : wake();
$('#mic').append(icon('mic')); $('#send').append(icon('send')); $('#mic').onclick = listen; $('#ask').onsubmit = e => { e.preventDefault(); if (pending) return; const v = $('#text').value; $('#text').value = ''; ask(v); };
for (const [i, action, l, times] of [['down', 'volume_down', 'Quieter', 4], ['up', 'volume_up', 'Louder', 4], ['mute', 'mute', 'Mute', 1], ['play', 'play_pause', 'Play or pause', 1], ['next', 'next', 'Next', 1]]) { const b = el('button', '', icon(i)); b.dataset.l = l; b.onclick = () => { navigator.vibrate?.(15); send({ op: 'media', action, times }, 0); }; $('#keys').append(b); }
async function connect() {
  const master = await key().catch(() => null); if (!master) { paint(); return show('asleep', t('On your PC, open BK, then Settings, Phone remote, and scan the code with this phone.')); }
  link?.close(); link = await makeLink(master, 'phone'); show('thinking', t('Looking for your PC…')); paint();
  link.listen(m => { if (m.op !== 'stale') got(m); }, () => { if (!pending) send({ op: 'ping' }); });
}
addEventListener('online', () => { if (link && !pending) connect(); });
addEventListener('hashchange', () => location.reload());
document.addEventListener('visibilitychange', () => { if (link && !document.hidden && !pending && !link.alive()) connect(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
connect();

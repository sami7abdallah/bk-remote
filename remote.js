import { mountGhost } from './ghost.js';
import { makeLink, importSecret, unb64 } from './link.js';
import { saveKey, readKey } from './key.js';
import { player, ready } from './voice.js';
const app = window.BKApp; // BKApp exists only inside the Android app
let bkSays = null;
const buzz = ms => app ? app.buzz(ms) : navigator.vibrate?.(ms), hush = () => { if (bkSays?.stop()) link?.send({ op: 'hush' }).catch(() => {}); bkSays = null; };
const $ = s => document.querySelector(s);
const AR = { 'From your PC': 'من جهازك', 'Getting your file…': 'أستلم الملف…', 'Save': 'احفظ', 'Open': 'افتح', 'Saved in Downloads': 'حُفظ في التنزيلات', 'It could not be saved.': 'لم أتمكن من حفظه.', 'No app on this phone opens this kind of file.': 'لا يوجد تطبيق يفتح هذا النوع من الملفات.', 'The file did not arrive completely.': 'لم يصل الملف كاملًا.', 'Try again': 'حاول مرة أخرى', 'This file is no longer on the PC\'s list.': 'لم يعد هذا الملف متاحًا.', 'Someone else at your desk': 'شخص آخر على مكتبك', 'Show BK\'s calls on the full screen': 'اعرض مكالمات BK على الشاشة كاملة', 'BK closed by itself last time. Send a picture of this:': 'أُغلق BK من تلقاء نفسه في المرة الماضية. أرسل صورة لهذا:', 'Let BK ring like a call': 'اسمح لـ BK أن يرن كالمكالمة', 'Scan the code': 'امسح الكود', 'Close': 'إغلاق', 'On your PC, open BK, then Settings, Phone remote, Pair my phone. Then press the button here.': 'في جهازك افتح BK، ثم الإعدادات، «ريموت الجوال»، «اربط جوالي». بعدها اضغط الزر هنا.', 'Point the camera at the code on your PC': 'وجّه الكاميرا إلى الكود الموجود على جهازك', 'The camera is not allowed. Turn it on for BK in the phone settings.': 'الكاميرا غير مسموحة. فعّلها لـ BK من إعدادات الجوال.', 'The microphone is not allowed. Turn it on for BK in the phone settings.': 'المايك غير مسموح. فعّله لـ BK من إعدادات الجوال.', 'This phone has no speech service. Install or turn on the Google app, or type.': 'لا توجد خدمة كلام في هذا الجوال. ثبّت تطبيق Google أو فعّله، أو اكتب.', 'That is not a BK code.': 'هذا ليس كود BK.', 'BK\'s voice did not come. Here is the text.': 'لم يصل صوت BK. هذا هو النص.', 'locked': 'مقفل', 'BK is awake. Your PC is locked: questions and calendar work, WhatsApp needs you to unlock it.': 'BK صاحي. شاشة جهازك مقفلة: الأسئلة والمواعيد تعمل، لكن الواتساب يحتاج أن تفتح القفل.', 'Wake BK': 'صحّي BK', 'Put BK to sleep': 'نوّم BK', 'BK is awake': 'BK صاحي', 'BK is asleep': 'BK نايم', 'Looking for your PC…': 'أبحث عن جهازك…', 'Your PC is not answering. It may be off or without internet.': 'جهازك لا يرد. ممكن يكون مغلقًا أو بدون إنترنت.', 'Waking BK…': 'أصحّي BK…', 'Thinking…': 'أفكر…', 'Still working…': 'ما زلت أعمل…', 'Listening…': 'أسمعك…', 'Ask BK anything': 'اسأل BK أي شيء', 'Talk': 'تكلم', 'Send': 'إرسال', 'Yes': 'نعم', 'No': 'لا', 'BK wants your OK': 'يحتاج BK موافقتك', 'On your PC, open BK, then Settings, Phone remote, and scan the code with this phone.': 'في جهازك افتح BK، ثم الإعدادات، «ريموت الجوال»، وامسح الكود بهذا الجوال.', 'Your phone\'s clock is wrong. Set it to automatic.': 'ساعة جوالك غير صحيحة. اجعلها تلقائية.', 'This browser cannot listen. Use Chrome, or type.': 'هذا المتصفح لا يسمع. استخدم Chrome أو اكتب.', 'I did not hear anything.': 'لم أسمع شيئًا.', 'I cannot reach the message relay. Try again in a moment.': 'لا أقدر أصل إلى وسيط الرسائل. حاول بعد قليل.', 'No internet on this phone.': 'لا يوجد إنترنت في هذا الجوال.', 'Quieter': 'اخفض الصوت', 'Louder': 'ارفع الصوت', 'Play or pause': 'تشغيل أو إيقاف', 'Mute': 'اكتم', 'Next': 'التالي', 'Command shortened here': 'الأمر مختصر هنا', 'New code saved. This phone is now paired.': 'تم الحفظ. تم ربط هذا الجوال.' };
let lang = localStorage.lang || (navigator.language.startsWith('ar') ? 'ar' : 'en');
const t = s => lang === 'ar' ? AR[s] || s : s;
const PATH = { mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3', stop: 'M7 7h10v10H7z', send: 'M5 12h14M13 6l6 6-6 6', down: 'M4 9v6h4l5 4V5L8 9zM17 12h5', up: 'M4 9v6h4l5 4V5L8 9zM17 12h5M19.500 9.500v5', mute: 'M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6', play: 'M5 5l8 7-8 7zM17 5v14M21 5v14', next: 'M5 5l10 7-10 7zM19 5v14' };
function icon(n) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'i'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', PATH[n]); s.append(p); return s; }
function el(tag, cls, ...kids) { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(Boolean)); return e; }
const line = (cls, text) => { const p = el('p', cls, text); p.dir = 'auto'; return p; };
const ghost = mountGhost($('#ghost')); let mood = 'asleep';
const show = (m, text = '') => { ghost.set(mood = m); $('#status').textContent = text; };
const say = n => { document.body.classList.add('busy'); $('#talk').append(n); n.scrollIntoView({ behavior: 'smooth', block: 'end' }); };

async function key() {
  const m = /^#k=([\w-]{43})$/.exec(location.hash);
  if (m) { history.replaceState(null, '', location.pathname); const k = await importSecret(unb64(m[1])); await saveKey(k); $('#status').textContent = t('New code saved. This phone is now paired.'); navigator.storage?.persist?.(); }
  return readKey();
}

let link = null, on = null, pending = null, timer = null, q = 0;
async function send(m, patience = 9000) {
  clearTimeout(timer);
  try { await link.send(m); if (patience) timer = setTimeout(() => { on = null; paint(); pending = null; show('asleep', t('Your PC is not answering. It may be off or without internet.')); }, patience); }
  catch (e) { pending = null; show(on ? 'idle' : 'asleep', ''); $('#status').textContent = t(!navigator.onLine ? 'No internet on this phone.' : 'I cannot reach the message relay. Try again in a moment.'); paint(); }
}
function got(m) {
  if (m.op === 'voice') return void (bkSays?.q === m.q && bkSays.add(m));
  if (m.op === 'pic') return guest(m);
  if (m.op === 'files') return offered(m.list);
  if (m.op === 'piece') return piece(m);
  if (m.op === 'push') return void app?.push?.(JSON.stringify(m.set));
  if (m.op === 'feel') return ghost.feel(['mad', 'shy'].includes(m.feel) ? m.feel : '');
  if (m.op === 'busy') { if (m.q === pending) { clearTimeout(timer); timer = setTimeout(() => { pending = null; show('idle', t('Your PC is not answering. It may be off or without internet.')); paint(); }, 150000); show('thinking', t('Still working…')); } return; }
  clearTimeout(timer); clearTimeout(hi);
  if (m.op === 'clock') { pending = null; show('idle', t('Your phone\'s clock is wrong. Set it to automatic.')); }
  if (m.op === 'state') { on = m.on; $('#pc').textContent = (m.pc || '') + (m.locked ? ' · ' + t('locked') : ''); $('#pc').title = ''; if (!pending) show(on ? 'idle' : 'asleep', t(!on ? 'BK is asleep' : m.locked ? 'BK is awake. Your PC is locked: questions and calendar work, WhatsApp needs you to unlock it.' : 'BK is awake')); if (m.woke) buzz(60); if (want) doWant(); signUp(); askPic(); askFiles(); }
  if (m.op === 'confirm') confirmCard(m);
  if (m.op === 'reply') {
    if (m.q && m.q !== pending) return; $('#talk').replaceChildren(); /* only the answer to the current task stays */ pending = null; on = true; show('idle');
    for (const c of m.cards || []) { const b = el('div', 'card', el('h3', '', c.title), ...(c.lines || []).map(x => line('', x)), c.steps && el('ol', '', ...c.steps.map(x => el('li', '', x)))); b.dir = 'auto'; say(b); }
    say(line(m.error ? 'err' : 'bk', m.text)); if (m.voiced && voice) sayWithBK(m.q); askFiles();
  }
  paint();
}
function confirmCard(m) {
  const acts = el('div', 'acts'), a = ok => { acts.replaceChildren(t(ok ? 'Yes' : 'No')); show('thinking', t('Thinking…')); send({ op: 'confirm', id: m.id, ok }, 100000); };
  for (const [ok, label] of [[true, 'Yes'], [false, 'No']]) { const b = el('button', 'pill' + (ok ? ' full' : ''), t(label)); b.onclick = () => a(ok); acts.append(b); }
  const pre = el('pre', '', m.detail + (m.cut ? '…' : '')); pre.dir = 'auto'; say(el('div', 'card', el('h3', '', t('BK wants your OK')), line('', m.title), m.detail && pre, m.cut && line('', t('Command shortened here')), acts)); show('listening', t('BK wants your OK')); buzz(180);
}
let voice = localStorage.quiet !== '1';
// BK speaks only with its own voice, made on the PC.
const noVoice = () => { $('#status').textContent = t('BK\'s voice did not come. Here is the text.'); };
function sayWithBK(q, patience) {
  hush(); if (!ready()) return noVoice();
  bkSays = player({ q, patience, level: v => ghost.level(v), started: () => show('speaking'), ended: () => { if (mood === 'speaking') show('idle'); }, failed: noVoice });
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
// Somebody else used the PC: the picture comes in pieces over the encrypted line and stays on this phone's screen.
let bits = { at: 0 }, picAt = 0;
function askPic(now) { if (!link || (!now && Date.now() - picAt < 15000)) return; picAt = Date.now(); link.send({ op: 'pic', since: +localStorage.pic || 0 }).catch(() => {}); }
function guest(m) {
  if (m.at <= (+localStorage.pic || 0)) return; if (bits.at !== m.at) bits = { at: m.at, p: [] }; bits.p[m.k] = m.d; if (bits.p.filter(Boolean).length < m.n) return;
  const img = el('img'); img.src = URL.createObjectURL(new Blob(bits.p.map(d => Uint8Array.from(atob(d), c => c.charCodeAt(0))), { type: 'image/jpeg' })); img.alt = t('Someone else at your desk'); img.style.cssText = 'width:100%;border-radius:14px;display:block';
  localStorage.pic = m.at; bits = { at: 0 }; const b = el('div', 'card guest', el('h3', '', t('Someone else at your desk')), line('', new Date(m.at).toLocaleString(lang === 'ar' ? 'ar-u-nu-latn-ca-gregory' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })), img); say(b); buzz(60);
}
// Files the user asked for: fetched a few pieces at a time, lost ones again, then shown with a button to save.
let file = null, todo = [];
const askFiles = () => { if (link && !file) link.send({ op: 'files', since: +localStorage.file || 0 }).catch(() => {}); };
function offered(list) { if (!Array.isArray(list) || file) return; todo = list.filter(x => x.at > (+localStorage.file || 0) && x.n > 0 && x.n < 2000); nextFile(); }
function nextFile() {
  const x = todo.shift(); if (!x) { file = null; return; }
  const text = line('', ''); file = { ...x, got: [], have: 0, text, tries: 0, box: el('div', 'card guest', el('h3', '', t('From your PC')), line('', x.name), text) }; say(file.box); fetchMore();
}
function fetchMore() {
  const f = file; if (!f) return; clearTimeout(f.timer); f.text.textContent = `${t('Getting your file…')} ${Math.floor(f.have / f.n * 100)}%`;
  f.want = []; for (let k = 0; k < f.n && f.want.length < 6; k++) if (!f.got[k]) f.want.push(k);
  link.send({ op: 'piece', id: f.id, k: f.want }).catch(() => {});
  f.timer = setTimeout(() => { if (file !== f) return; if (++f.tries > 8) return failed(f, 'The file did not arrive completely.'); fetchMore(); }, 7000);
}
function failed(f, why) { clearTimeout(f.timer); file = null; todo = []; f.text.textContent = t(why); const b = el('button', 'pill', t('Try again')); b.onclick = () => { f.box.remove(); askFiles(); }; f.box.append(b); }
function piece(m) {
  const f = file; if (!f || m.id !== f.id) return; if (m.gone) { localStorage.file = f.at; clearTimeout(f.timer); f.text.textContent = t('This file is no longer on the PC\'s list.'); return nextFile(); }
  if (!(m.k >= 0 && m.k < f.n) || f.got[m.k]) return; f.got[m.k] = Uint8Array.from(atob(m.d), c => c.charCodeAt(0)); f.have++; f.tries = 0;
  if (f.have === f.n) { clearTimeout(f.timer); if (f.got.reduce((n, p) => n + p.length, 0) !== f.size) return failed(f, 'The file did not arrive completely.'); localStorage.file = f.at; arrived(f); return nextFile(); }
  if (f.want.every(k => f.got[k])) fetchMore();
}
const KIND = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp', pdf: 'application/pdf', txt: 'text/plain', csv: 'text/csv', mp4: 'video/mp4', mov: 'video/quicktime', mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', zip: 'application/zip', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' };
function arrived(f) {
  const type = KIND[/\.(\w+)$/.exec(f.name)?.[1].toLowerCase()] || 'application/octet-stream', blob = new Blob(f.got, { type }); f.text.textContent = f.size < 1e5 ? Math.ceil(f.size / 1e3) + ' KB' : (f.size / 1e6).toFixed(1) + ' MB'; buzz(60);
  if (type.startsWith('image/')) { const img = el('img'); img.src = URL.createObjectURL(blob); img.alt = f.name; img.style.cssText = 'width:100%;border-radius:14px;display:block;margin:10px 0'; f.box.append(img); }
  const b = el('button', 'pill full', t('Save')); f.box.append(b);
  b.onclick = () => {
    if (!app?.saveStart) { const a = el('a'); a.href = URL.createObjectURL(blob); a.download = f.name; a.click(); return; }
    let where = ''; if (app.saveStart(f.name, type)) { let ok = true; for (const p of f.got) { let s = ''; for (let i = 0; i < p.length; i += 8192) s += String.fromCharCode(...p.subarray(i, i + 8192)); if (!(ok = app.saveMore(btoa(s)))) break; } where = app.saveEnd(ok); }
    if (!where) { f.text.textContent = t('It could not be saved.'); return; }
    f.text.textContent = t('Saved in Downloads'); b.textContent = t('Open'); b.onclick = () => { if (!app.openSaved(where, type)) f.text.textContent = t('No app on this phone opens this kind of file.'); };
  };
  f.box.scrollIntoView({ behavior: 'smooth', block: 'end' });
}
// Notifications: the PC sends the settings, Android signs up, and the PC gets this phone's address.
let signed = false;
function signUp() { if (signed || !app?.push) return; signed = true; link.send({ op: 'push' }).catch(() => { signed = false; }); }
window.bkPush = token => {
  if (token) link?.send({ op: 'token', token, games: app?.games?.() === true }).catch(() => {}); else signed = false;
  if (token && !app.canRing()) { const b = el('button', 'pill', t('Let BK ring like a call')); b.onclick = () => { app.allowRing(); b.remove(); }; say(b); }
  if (token && app.canCover && !app.canCover()) { const b = el('button', 'pill', t('Show BK\'s calls on the full screen')); b.onclick = () => { app.allowCover(); b.remove(); }; say(b); }
};
// The user answered BK's call
function sayCall() {
  want = ''; const text = app.said(); if (!text) return; hush(); for (const x of [...$('#talk').children]) if (!x.classList.contains('guest')) x.remove(); say(line('bk', text)); askPic(true); let n = 0;
  const go = () => { if (link) { const id = 'call' + Date.now(); sayWithBK(id, 20000); link.send({ op: 'say', q: id, text }).catch(() => {}); } else if (++n > 50) noVoice(); else setTimeout(go, 400); }; // the app may just be starting: the line to the PC needs a moment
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

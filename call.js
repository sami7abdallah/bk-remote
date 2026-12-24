// Runs unseen behind the call screen. It fetches BK's own voice while the phone still rings, so the answer is heard at once,
// and it carries the answer It's me or Not me, or Yes or No to a game, to the PC. It sends no other orders.
import { makeLink } from './link.js';
import { readKey } from './key.js';
import { player, ready } from './voice.js';
const app = window.BKCall, q = 'ring' + Date.now(), text = app.said(), id = app.ask(); let link = null, told = false; const pic = [];
const says = player({ q, hold: true, patience: 20000, failed: () => app.silent(), ended: () => link?.send({ op: 'hush' }).catch(() => {}) });
window.bkAnswer = () => { ready(); says.release(); };
window.bkReply = async () => {
  const mine = app.mine(); if (!mine || told || !link) return; told = true; says.stop(); const late = setTimeout(() => app.result('none'), 10000);
  link.listen2 = m => { clearTimeout(late); app.result(m.done); };
  for (let n = 0; n < 3; n++) try { await link.send({ op: 'mine', id, me: mine === 'me' }); return; } catch {}
};
ready(); if (app.answered()) window.bkAnswer();
const master = await readKey().catch(() => null);
if (!master || !text) { says.add({ i: 0, rest: text || ' ' }); if (id) app.result('none'); }
else {
  const l = await makeLink(master, 'phone'); l.listen(m => {
    if (m.op === 'pic' && id && app.picture) { pic[m.k] = atob(m.d); if (pic.filter(Boolean).length === m.n) app.picture(btoa(pic.join(''))); return; } // who it is, before the answer
    if (m.op === 'voice' && m.q === q) says.add(m); if (m.op === 'mine' && m.id === id) l.listen2?.(m); }); link = l;
  window.bkReply(); // pressed while this page was still loading
  if (id) link.send({ op: 'pic', since: 0, recent: true, id }).catch(() => {});
  for (let n = 0; n < 3; n++) try { await link.send({ op: 'say', q, text }); break; } catch {}
}

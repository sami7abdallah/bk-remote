// Runs unseen behind the call screen of a locked phone. It fetches BK's own voice while the phone still rings, so the answer is heard at once.
// It can only play what BK already said. It sends no orders to the PC.
import { makeLink } from './link.js';
import { readKey } from './key.js';
import { player, ready } from './voice.js';
const app = window.BKCall, q = 'ring' + Date.now(), text = app.said(); let link = null;
const says = player({ q, hold: true, patience: 20000, failed: () => app.silent(), ended: () => link?.send({ op: 'hush' }).catch(() => {}) });
window.bkAnswer = () => { ready(); says.release(); };
ready(); if (app.answered()) window.bkAnswer();
const master = await readKey().catch(() => null);
if (!master || !text) says.add({ i: 0, rest: text || ' ' });
else {
  link = await makeLink(master, 'phone'); link.listen(m => { if (m.op === 'voice' && m.q === q) says.add(m); });
  for (let n = 0; n < 3; n++) try { await link.send({ op: 'say', q, text }); break; } catch {}
}

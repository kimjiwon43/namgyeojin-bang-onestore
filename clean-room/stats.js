import './metrics.js?v=1';
// 익명 플레이 지표. 방 하나를 한 판으로 세고, 단계(level)는 몇 번째로 밝히는 방인지다.
// 원스토어는 신고를 고쳐 2026-12-26에 켰다.
// 스토브에는 신고란이 없고 약관이 동의 없는 수집을 막는다. 그래서 이 저장소의 index.html(스토브판)은
// 이용자가 시작 화면에서 '보내기'를 고르기 전까지 아무것도 보내지 않는다.
const q = new URLSearchParams(location.search);
const onestore = /onestore\.html$/.test(location.pathname), BOX = 'namgyeojin-bang.metrics', ASKED = 'namgyeojin-bang.asked';
let stove = [document.referrer, ...(location.ancestorOrigins || [])].some(u => /onstove\.com/.test(u));
try { if (stove) sessionStorage.setItem('nb_stove', '1'); else stove = sessionStorage.getItem('nb_stove') === '1'; } catch {}   // 언어를 바꾸면 referrer가 바뀐다
let asked = true, open = true;
if (!onestore) try {
  const d = JSON.parse(localStorage.getItem(BOX)) || {};
  asked = d.on === true || localStorage.getItem(ASKED) === '1';
  if (!asked) { d.on = false; localStorage.setItem(BOX, JSON.stringify(d)); }
} catch { open = false; }   // 답을 저장할 수 없는 브라우저에서는 묻지도 보내지도 않는다
const test = ['autostart', 'stage', 'solve', 'tour', 'room', 'lights', 'previewIntro', 'demo', 'continue'].some(k => q.has(k));
const m = createMetrics({ game: 'namgyeojin-bang', key: open ? 'G-YJ2WB3Q6NX' : '', version: '1', edition: onestore ? 'onestore' : stove ? 'stove' : undefined, muted: () => test });
let rooms = null, tut = false;
const lit = () => rooms.filter(r => r.bulbInstalled && r.lightOn).length;
const next = () => { if (lit() < rooms.length) m.start(lit() + 1); };
export const stats = {
  m,
  get ask() { return m.ready && !asked; },
  answer(yes) { asked = true; try { localStorage.setItem(ASKED, '1'); } catch {} if (yes !== m.on) m.choose(yes); },
  enter(list) { if (rooms) return; rooms = list; for (const r of rooms) if (r.lightOn) r.counted = true; next(); },
  room(r) { if (!rooms || r.counted) return; r.counted = true; m.end('win', { room: r.id }); next(); },
  guide(result) { if (tut) return; tut = true; m.log('tutorial', { step: 'guide', result }); },
  ending() { m.log('ending'); },
  log(event, props) { m.log(event, props); },
  // 광고가 있는 곳(원스토어 앱)에서만 부르고, 결과를 남긴다
  async ad(place) { if (!window.__storeAd) return; const ok = await window.__storeAd(); if (ok) m.log('ad', { kind: 'interstitial', result: 'shown', place }); }
};

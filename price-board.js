/* 신차 가격표 게시판 (#pricelist) + 재고 카드의 '출시가격표' 버튼
   가격표는 이 화면 안에서 이미지로 바로 보여준다. 이미지 파일은 저장소에 두지 않고 원래 주소에서 불러온다.
   자료: data/price_index.json, data/price_images.json (scripts/build_price_index.py). 재고 페이지는 이 파일을 불러오기만 한다. */
(() => {
'use strict';
const main = document.querySelector('main'), nav = document.querySelector('nav.view-nav');
if (!main || !nav || document.getElementById('pboard')) return;
const HASH = '#pricelist';
const css = `
body.pb-mode main>*:not(#pboard){display:none!important}
#pboard{display:none;max-width:960px;margin:28px auto 60px;padding:0 16px;color:#222;font-size:14px}
body.pb-mode #pboard{display:block}
#pboard .pb-box{background:#fff;border:1px solid #e6e6e6;border-radius:14px;padding:22px 20px;box-shadow:0 4px 18px #0000000d}
#pboard h2{margin:0 0 4px;font-size:20px}#pboard .pb-sub{margin:0 0 14px;color:#767676;font-size:13px}
#pboard .pb-pick{display:grid;grid-template-columns:1fr 1.3fr 1fr 1.7fr;gap:10px}
#pboard label{display:block;font-size:12px;font-weight:700;color:#555}
#pboard input,#pboard select{display:block;width:100%;box-sizing:border-box;height:44px;margin-top:4px;border:1px solid #ccc;border-radius:9px;padding:0 12px;font-size:16px;background:#fff;color:#222}
#pboard input:focus-visible,#pboard select:focus-visible{outline:2px solid #d9001b55;border-color:#d9001b}
.pb-car{margin:16px 0 0;padding:12px 14px;border-radius:10px;background:#fff4f5;line-height:1.6}.pb-car b{font-size:15px}.pb-car button{margin-left:8px;border:1px solid #ddd;border-radius:8px;background:#fff;padding:5px 10px;font-size:12.5px;color:#333}
.pb-group{margin:24px 0 6px;font-size:16px;font-weight:800}.pb-group small{margin-left:6px;font-size:12px;font-weight:400;color:#767676}
.pb-row{display:grid;grid-template-columns:150px 132px 1fr auto;gap:4px 14px;align-items:center;padding:12px 4px;border-bottom:1px solid #eee}
.pb-row.first{border-top:1px solid #e0e0e0}
.pb-row.hit{background:#fff4f5;border-radius:10px;padding-left:10px;padding-right:10px}
.pb-y b{display:block;font-size:14.5px}.pb-y small,.pb-d small{display:block;font-size:12px;color:#767676;word-break:keep-all}
.pb-d b{font-variant-numeric:tabular-nums;font-size:14.5px;font-weight:600}.pb-row.launch .pb-d b{font-weight:800;color:#d9001b}
.pb-tags{display:flex;flex-wrap:wrap;gap:5px;align-items:center}.pb-tags i{font-style:normal;font-size:12px;font-weight:700;border-radius:6px;padding:2px 8px;background:#f0f0f0;color:#444;white-space:nowrap}
.pb-tags i.new{background:#d9001b;color:#fff}.pb-tags i.mine{background:#222;color:#fff}.pb-tags small{flex-basis:100%;font-size:12px;color:#767676;word-break:keep-all}
.pb-go{display:flex;gap:6px;justify-content:flex-end}.pb-go a,.pb-go button,.pb-go span{display:inline-flex;align-items:center;height:34px;border:1px solid #ddd;border-radius:8px;padding:0 11px;font-size:12.5px;font-weight:600;color:#333;text-decoration:none;white-space:nowrap;background:#fff}
.pb-go button{cursor:pointer;font-family:inherit}.pb-go .doc{border-color:#d9001b;color:#d9001b}.pb-go a:hover,.pb-go button:hover{border-color:#333}.pb-go span{border-style:dashed;color:#767676;font-weight:400}
.pb-more{grid-column:1/-1;font-size:12.5px;color:#555}.pb-more summary{cursor:pointer;color:#767676;width:max-content;padding:2px 0}.pb-more>button{display:block;border:0;background:none;padding:6px 0;color:#333;font:inherit;text-decoration:underline;text-align:left;cursor:pointer}
.pb-none{padding:26px 4px;color:#767676;line-height:1.7}.pb-all{display:block;margin:16px auto 0;border:1px solid #ccc;border-radius:999px;background:#fff;padding:9px 20px;font-size:13px;font-weight:700;color:#333}
#pboard .pb-note{margin-top:18px;font-size:12px;color:#767676;line-height:1.65}#pboard .pb-note a{color:#555}
.actions .pb-link{grid-column:1/-1}
.pb-sheet{margin:14px 0 0}.pb-sheet h3{margin:0 0 2px;font-size:16px}.pb-sheet p{margin:0 0 10px;font-size:12.5px;color:#767676;line-height:1.6}
.pb-imgs{display:grid;gap:8px}.pb-imgs button{display:block;width:100%;padding:0;border:1px solid #e0e0e0;border-radius:6px;background:#fafafa;cursor:zoom-in;min-height:120px}.pb-imgs img{display:block;width:100%;height:auto;border-radius:5px}
.pb-imgs .bad{min-height:0;padding:16px;color:#767676;font-size:13px}
#pbView{border:0;padding:0;margin:0;width:100vw;height:100dvh;max-width:none;max-height:none;background:#f1f1f1;color:#222}
#pbView::backdrop{background:#000a}#pbView[open]{display:flex;flex-direction:column}
.pv-top{display:flex;align-items:center;gap:8px;padding:10px 14px;background:#fff;border-bottom:1px solid #ddd}
.pv-top div{flex:1;min-width:0}.pv-top b{display:block;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pv-top small{display:block;font-size:12px;color:#767676;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pv-top button{flex:none;height:40px;min-width:40px;border:1px solid #ccc;border-radius:9px;background:#fff;color:#222;font:600 13px inherit;font-family:inherit;padding:0 12px;cursor:pointer}.pv-top button:disabled{opacity:.35;cursor:default}.pv-top .x{background:#222;border-color:#222;color:#fff}
.pv-body{flex:1;overflow:auto;padding:12px;-webkit-overflow-scrolling:touch}.pv-body .pb-imgs{width:min(1000px,100%);margin:0 auto}.pv-body.big .pb-imgs{width:1600px;max-width:none;margin:0}.pv-body.big .pb-imgs button{cursor:zoom-out}
.view-nav a[data-tool="pricelist"].on{background:#d9001b;border-color:#d9001b;color:#fff}
@media(max-width:700px){#pboard .pb-box{padding:18px 14px}#pboard .pb-pick{grid-template-columns:1fr 1fr}#pboard .pb-pick label:nth-child(2),#pboard .pb-pick label:nth-child(4){grid-column:auto}
.pb-row{grid-template-columns:1fr auto;gap:6px 10px}.pb-tags{grid-column:1/-1}.pb-d{text-align:right}.pb-go{grid-column:1/-1;justify-content:stretch}.pb-go>*{flex:1;justify-content:center;height:40px!important}}
`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s || '').replace(/[\s\-·()]/g, '').toLowerCase();
const dot = d => d.replaceAll('-', '.');
const el = document.createElement('section');
el.id = 'pboard'; el.setAttribute('aria-labelledby', 'pbTitle');
el.innerHTML = `<div class="pb-box"><h2 id="pbTitle">신차 가격표</h2><p class="pb-sub">2022년형부터 국산차 가격표를 언제 나온 것인지와 함께 모았어요.</p>
<div class="pb-pick"><label>제조사<select id="pbMaker"></select></label><label>모델<select id="pbModel"></select></label><label>연형<select id="pbYear"></select></label>
<label>검색<input id="pbQ" type="search" autocomplete="off" placeholder="모델 · 차량번호"></label></div><div id="pbOut" aria-live="polite"><p class="pb-none">가격표를 불러오는 중이에요.</p></div>
<div class="pb-note"><span id="pbUpdated"></span>적용일은 다나와 자동차에 적힌 날짜예요. 가격표 이미지는 차프라이스에 올라온 것을 그대로 보여드려요. 저작권은 각 제조사에 있어요.<span id="pbOld"></span></div></div>`;
document.head.append(Object.assign(document.createElement('style'), {textContent: css}));
main.prepend(el);
const $ = id => document.getElementById(id);

/* 메뉴: 예전 '차량 가격표'(등급별 기본가)는 게시판 안의 링크로 옮긴다 */
const link = Object.assign(document.createElement('a'), {href: HASH, textContent: '가격표'});
link.dataset.tool = 'pricelist';
const old = nav.querySelector('[data-tool="prices"]');
if (old) { old.replaceWith(link); $('pbOld').innerHTML = '<br><a href="#prices">등급별 기본가와 옵션값 보기</a>'; } else nav.append(link);

let D = null, IMG = {}, busy = null, limit = 40, car = null;
const load = () => D ? Promise.resolve(D) : busy ||= Promise.all(['data/price_index.json', 'data/price_images.json'].map(u => fetch(u, {cache: 'no-cache'})
  .then(r => { if (!r.ok) throw Error(r.status); return r.json(); })))
  .then(([d, im]) => { D = d; IMG = im; $('pbUpdated').textContent = '마지막 확인 ' + dot(d.updated) + '. '; return d; })
  .catch(() => { busy = null; $('pbOut').innerHTML = '<p class="pb-none">가격표를 불러오지 못했어요. 새로고침해 주세요.</p>'; return null; });

/* ---- 재고 차량 → 모델·트랙·연형 ---- */
const ALIAS = {'아르카나-XM3': ['아르카나', 'xm3'], '그랑콜레오스': ['콜레오스']};
const stock = () => { try { return DATA.cars || []; } catch { return []; } };
function modelOf(c) {
  const n = norm(c.name), hits = [];
  D.models.forEach((m, i) => {
    if (!norm(c.brand).includes(norm(m.maker).slice(0, 2))) return;
    for (const a of ALIAS[m.chapriceSca] || [m.chapriceSca]) if (n.includes(norm(a))) hits.push([norm(a).length, i, m]);
  });
  if (!hits.length) return -1;
  const top = Math.max(...hits.map(h => h[0])), same = hits.filter(h => h[0] === top), ev = /전기/.test(c.fuel || '');
  const want = same.find(h => ev ? / 전기차$/.test(h[2].model) : /\bN$/.test(c.name.trim()) ? / N$/.test(h[2].model) : h[2].model === h[2].chapriceSca);
  return (want || same[0])[1];
}
function pick(c) {
  const i = modelOf(c); if (i < 0) return null;
  const m = D.models[i], reg = String(c.regDate || '').replaceAll('.', '-').slice(0, 10), y = +reg.slice(0, 4);
  const want = /리무진/.test(c.name + c.trim) && /하이리무진|G90|LWB/.test(c.name + c.trim) ? '리무진' : /하이브리드|HEV/i.test(c.name + c.trim) ? 'HEV' : '기본';
  // 하이브리드 가격이 같은 날 나온 행은 기본 행에 합쳐져 있다
  const on = (r, t) => r.track === t || t === 'HEV' && r.track === '기본' && r.lineups.some(l => /하이브리드|HEV/i.test(l));
  const track = m.rows.some(r => on(r, want)) ? want : '기본';
  // 한 모델 안에 다른 차가 섞여 있으면(티볼리 에어, 볼트 EUV 등) 이름이 맞는 것만
  const kin = r => ['에어', 'EUV', '칸', '플러스', 'GT'].every(w => !m.rows.some(x => x.gen.includes(w)) || r.gen.includes(w) === c.name.includes(w));
  const past = m.rows.filter(r => on(r, track) && r.dateStart <= reg && kin(r));
  const best = past.reduce((a, r) => !a || r.dateStart > a.dateStart ? r : a, null);
  const rows = past.filter(r => [y, y + 1].includes(parseInt(r.year)) || r === best);
  return {i, m, reg, y, best, rows, track};
}

/* ---- 가격표 이미지 ---- */
const SITE = 'https://chaprice.co.kr/data/';
const keyOf = url => { const q = new URL(url).searchParams; return q.get('bo_table') + '/' + q.get('wr_id'); };
const ymd = n => String(n).slice(0, 4) + '년 ' + +String(n).slice(4) + '월';
const months = ym => Math.floor(ym / 100) * 12 + ym % 100;
// 그 모델의 가격표 글, 새것 먼저. 하이브리드·리무진 글이 따로 없거나 오래됐으면 함께 실린 기본 글
const sheets = (m, track, ym, face) => {
  const all = (m.posts || []).map(([id, ym, t, title]) => ({key: m.board + '/' + id, ym, t, title})).filter(p => IMG[p.key]);
  const own = all.filter(p => p.t === track), base = all.filter(p => p.t === '기본'), a = own.find(p => p.ym <= ym), b = base.find(p => p.ym <= ym);
  if (!base.length || track === '기본') return base.length ? base : all;
  if (!a) return b || !own.length ? base : own;
  return b && months(b.ym) - months(a.ym) > 6 && (track !== '리무진' || face) ? base : own;
};
// 이 차가 나온 때의 가격표: 등록일까지 올라온 것 중 가장 가까운 글. 세대가 바뀐 직후면 새 세대의 첫 글
function sheetOf(p) {
  if (!p) return null;
  const ym = +p.reg.slice(0, 7).replace('-', ''), list = sheets(p.m, p.track, ym, /더 뉴/.test(p.name || '')), mine = list.filter(x => kinPost(x, p));
  const L = mine.length ? mine : list; if (!L.length) return null;
  const linked = p.best && p.best.chaprice.map(c => keyOf(c.url)).find(k => L.some(x => x.key === k));
  let i = linked ? L.findIndex(x => x.key === linked) : L.findIndex(x => x.ym <= ym), late = false;
  const born = p.best && Math.min(...p.m.rows.filter(r => r.gen === p.best.gen).map(r => +r.dateStart.slice(0, 7).replace('-', '')));
  if (!linked && born && (i < 0 || months(L[i].ym) < months(born) - 2) && /2022|출시/.test(p.best.year + p.best.type)) {
    const j = L.findLastIndex(x => x.ym >= born); if (j >= 0 && (i < 0 || L[j].ym - ym <= 100)) { i = j; late = L[j].ym > ym; }
  }
  if (i < 0) { i = L.length - 1; late = true; }
  return {list: L, i, late};
}
const kinPost = (x, p) => ['에어', 'EUV', '칸', '플러스', 'N라인'].every(w => !x.title.replace(/\s/g, '').includes(w) || /[·/&]/.test(x.title) || (p.name || '').replace(/\s/g, '').includes(w));
const pics = key => `<div class="pb-imgs">${(IMG[key] || []).map((f, n) => `<button type="button" data-pic="${n}" aria-label="${n + 1}쪽 크게 보기"><img src="${SITE}${esc(encodeURI(f))}" alt="가격표 ${n + 1}쪽" loading="${n < 2 ? 'eager' : 'lazy'}" decoding="async" referrerpolicy="no-referrer"></button>`).join('')}</div>`;
document.addEventListener('error', e => { const b = e.target.closest?.('.pb-imgs button'); if (b) { b.className = 'bad'; b.textContent = '이 쪽은 지금 불러오지 못했어요.'; } }, true);

const view = Object.assign(document.createElement('dialog'), {id: 'pbView'});
view.setAttribute('aria-label', '가격표');
view.innerHTML = '<div class="pv-top"><div><b></b><small></small></div><button type="button" data-v="old">이전</button><button type="button" data-v="new">다음</button><button type="button" class="x" data-v="x">닫기</button></div><div class="pv-body"></div>';
document.body.append(view);
let V = null;
function show(list, i, head, note, page) {
  V = {list, i, head, note}; const p = list[i], body = view.querySelector('.pv-body');
  view.querySelector('b').textContent = head || p.title; view.querySelector('small').textContent = [ymd(p.ym) + ' 가격표', note].filter(Boolean).join(' · ');
  view.querySelector('[data-v=old]').disabled = i >= list.length - 1; view.querySelector('[data-v=new]').disabled = i <= 0;
  body.classList.remove('big'); body.innerHTML = pics(p.key); body.scrollTop = 0;
  if (!view.open) { view.showModal(); document.documentElement.style.overflow = 'hidden'; }
  if (page) setTimeout(() => body.querySelectorAll('button')[page]?.scrollIntoView(), 60);
}
view.addEventListener('close', () => { document.documentElement.style.overflow = ''; view.querySelector('.pv-body').innerHTML = ''; });
view.addEventListener('click', e => {
  const v = e.target.closest('[data-v]')?.dataset.v, b = e.target.closest('[data-pic]');
  if (v === 'x') view.close(); else if (v) show(V.list, V.i + (v === 'old' ? 1 : -1), V.head, '');
  else if (b) { const body = view.querySelector('.pv-body'), box = b.getBoundingClientRect(), x = (e.clientX - box.left) / box.width, y = (e.clientY - box.top) / box.height;
    body.classList.toggle('big'); const n = b.getBoundingClientRect(), w = body.getBoundingClientRect();   // 누른 자리를 가운데로
    body.scrollLeft += n.left + x * n.width - w.left - w.width / 2; body.scrollTop += n.top + y * n.height - w.top - w.height / 2; }
});
const carHead = c => `${c.plate} ${c.name.trim()} ${c.trim || ''}`.trim();
const sheetNote = (c, s) => `${String(c.regDate).slice(0, 7)} 등록 ${s.late ? '차와 가장 가까운 가격표' : '당시 가격표'}`;
const carPick = c => { const p = pick(c); return p && {...p, name: c.name + c.trim}; };
function openCar(c) {
  load().then(d => { if (!d) return; const s = sheetOf(carPick(c));
    if (s) show(s.list, s.i, carHead(c), sheetNote(c, s)); else location.hash = HASH + '?car=' + encodeURIComponent(c.id); });
}
function openKey(key) {
  for (const m of D.models) { const all = (m.posts || []).map(([id, ym, t, title]) => ({key: m.board + '/' + id, ym, t, title})), hit = all.find(p => p.key === key);
    if (hit) { const L = all.filter(p => p.t === hit.t && IMG[p.key]), i = L.findIndex(p => p.key === key); if (i >= 0) return show(L, i); } }
}

/* ---- 화면 ---- */
function row(r, o = {}) {
  const [first, ...again] = r.chaprice.filter(c => IMG[keyOf(c.url)]), launch = r.type === '출시';
  const part = r.lineups.length && r.lineups.every(l => /하이루프|하이리무진|N ?라인/i.test(l)) && r.track === '기본' ? r.lineups.map(l => l.replace(/\s*\(.*?\)/g, '')).join(', ') : '';
  return `<div class="pb-row${launch ? ' launch' : ''}${o.hit ? ' hit' : ''}"><div class="pb-y"><b>${o.model ? esc(o.model) + ' ' : ''}${esc(r.year)}</b><small>${esc(r.gen)}</small></div>
<div class="pb-d"><b>${dot(r.dateStart)}</b><small>${launch ? '출시일' : '가격 적용일'}</small></div>
<div class="pb-tags"><i class="${launch ? 'new' : ''}">${esc(r.type)}</i><i>${r.track === 'HEV' ? '하이브리드' : esc(r.track)}</i>${o.hit ? '<i class="mine">등록일 기준</i>' : ''}${part ? '<small>' + esc(part) + '만 해당</small>' : ''}</div>
<div class="pb-go">${first ? `<button type="button" class="doc" data-sheet="${esc(keyOf(first.url))}">가격표 보기</button>` : '<span>가격표 없음</span>'}<a href="${esc(r.danawaUrl)}" target="_blank" rel="noopener noreferrer">다나와 상세↗</a></div>
${again.length ? `<details class="pb-more"><summary>같은 가격 ${again.length}건</summary>${again.map(a => `<button type="button" data-sheet="${esc(keyOf(a.url))}">${esc(a.title)}</button>`).join('')}</details>` : ''}</div>`;
}
function options() {
  const mk = $('pbMaker').value, md = $('pbModel').value;
  const list = D.models.map((m, i) => [m, i]).filter(([m]) => !mk || m.maker === mk);
  $('pbModel').innerHTML = '<option value="">전체</option>' + list.map(([m, i]) => `<option value="${i}">${esc(m.model)}</option>`).join('');
  if (list.some(([, i]) => String(i) === md)) $('pbModel').value = md;
  const sel = $('pbModel').value, years = [...new Set((sel ? [D.models[sel]] : list.map(l => l[0])).flatMap(m => m.rows.map(r => r.year)))].sort().reverse(), yr = $('pbYear').value;
  $('pbYear').innerHTML = '<option value="">전체</option>' + years.map(y => `<option>${esc(y)}</option>`).join('');
  if (years.includes(yr)) $('pbYear').value = yr;
}
function draw() {
  const out = $('pbOut');
  if (car) {
    const p = carPick(car), s = sheetOf(p), head = `<div class="pb-car"><b>${esc(car.plate)}</b> ${esc(car.name.trim())} ${esc(car.trim || '')} · ${esc(String(car.regDate).slice(0, 7))} 등록<button type="button" id="pbClear">차량 선택 해제</button></div>`;
    if (!p) { out.innerHTML = head + '<p class="pb-none">이 차종의 가격표는 아직 없어요.</p>'; return; }
    out.innerHTML = head + (s ? `<div class="pb-sheet"><h3>${esc(ymd(s.list[s.i].ym))} 가격표</h3><p>${esc(sheetNote(car, s))}예요. 이미지를 누르면 크게 보여요.</p>${pics(s.list[s.i].key)}</div>` : '<p class="pb-none">이 차가 나온 때의 가격표 이미지는 아직 없어요.</p>')
      + (p.rows.length ? `<details class="pb-more"${s ? '' : ' open'}><summary>이 무렵 가격이 바뀐 날 ${p.rows.length}건</summary>` + p.rows.map((r, i) => row(r, {hit: r === p.best}).replace('pb-row', 'pb-row' + (i ? '' : ' first'))).join('') + '</details>' : '')
      + `<button type="button" class="pb-all" id="pbWhole">${esc(p.m.model)} 가격표 전체 보기</button>`;
    $('pbWhole').onclick = () => { car = null; $('pbQ').value = ''; $('pbMaker').value = p.m.maker; options(); $('pbModel').value = p.i; options(); history.replaceState(null, '', HASH); draw(); };
    return;
  }
  const mk = $('pbMaker').value, sel = $('pbModel').value, yr = $('pbYear').value, q = norm($('pbQ').value);
  const rows = D.models.flatMap((m, i) => (!mk || m.maker === mk) && (!sel || String(i) === sel) ? m.rows.filter(r => !yr || r.year === yr)
    .filter(r => !q || norm(m.maker + m.model + m.chapriceSca + r.gen + r.year + (r.track === 'HEV' ? '하이브리드' : '') + r.chaprice.map(c => c.title).join('')).includes(q)).map(r => [m, r]) : []);
  if (!rows.length) { out.innerHTML = `<p class="pb-none">${/\d{2,3}[가-힣]\d{4}$/.test(q) ? '재고에 없는 차량번호라 등록일을 알 수 없어요. 제조사, 모델, 연형을 고르면 그때 가격표를 볼 수 있어요.' : '조건에 맞는 가격표가 없어요.'}</p>`; return; }
  const one = new Set(rows.map(r => r[0])).size === 1;
  if (one) {
    const by = new Map(); for (const [, r] of rows) by.has(r.year) ? by.get(r.year).push(r) : by.set(r.year, [r]);
    out.innerHTML = [...by].sort((a, b) => b[0].localeCompare(a[0])).map(([y, l]) => `<div class="pb-group">${esc(rows[0][0].model)} ${esc(y)}<small>${l.length}건</small></div>` + l.map((r, i) => row(r).replace('pb-row', 'pb-row' + (i ? '' : ' first'))).join('')).join('');
    return;
  }
  rows.sort((a, b) => b[1].dateStart.localeCompare(a[1].dateStart));
  out.innerHTML = `<div class="pb-group">최근에 나온 순서<small>${rows.length}건</small></div>` + rows.slice(0, limit).map(([m, r], i) => row(r, {model: m.model}).replace('pb-row', 'pb-row' + (i ? '' : ' first'))).join('')
    + (rows.length > limit ? `<button type="button" class="pb-all" id="pbMore">더 보기 (${rows.length - limit}건 남음)</button>` : '');
  if ($('pbMore')) $('pbMore').onclick = () => { limit += 40; draw(); };
}
function init() {
  if ($('pbMaker').options.length) return;
  const n = [...new Set(D.models.map(m => m.maker))];
  $('pbMaker').innerHTML = '<option value="">전체</option>' + n.map(x => `<option>${esc(x)}</option>`).join('');
  options();
}
for (const id of ['pbMaker', 'pbModel', 'pbYear']) $(id).addEventListener('change', () => { car = null; limit = 40; if (id === 'pbMaker') $('pbModel').value = ''; options(); draw(); });
$('pbQ').addEventListener('input', () => {
  if (!D) return;
  const q = norm($('pbQ').value); limit = 40;
  car = /\d{2,3}[가-힣]\d{4}$/.test(q) ? stock().find(c => norm(c.plate) === q) || null : null;
  draw();
});
$('pbOut').addEventListener('click', e => {
  const k = e.target.closest('[data-sheet]')?.dataset.sheet, pic = e.target.closest('[data-pic]'); if (k) return openKey(k);
  if (pic && car) { const s = sheetOf(carPick(car)); return show(s.list, s.i, carHead(car), sheetNote(car, s), +pic.dataset.pic); }
  if (e.target.id === 'pbClear') { car = null; $('pbQ').value = ''; history.replaceState(null, '', HASH); draw(); } });

function sync() {
  const on = location.hash === HASH || location.hash.startsWith(HASH + '?');
  document.body.classList.toggle('pb-mode', on);
  link.classList.toggle('on', on || location.hash === '#prices');
  if (on) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
  if (!on) return;
  const id = new URLSearchParams(location.hash.split('?')[1] || '').get('car');
  load().then(d => { if (!d) return; init(); car = id ? stock().find(c => String(c.id) === id) || null : null; if (car) $('pbQ').value = ''; draw();
    scrollTo(0, 0); });
}
addEventListener('hashchange', sync); sync();

/* ---- 재고 카드 버튼 ---- */
function buttons(root) {
  for (const card of root.querySelectorAll('article.card[data-car-id]')) {
    const a = card.querySelector('.actions'); if (!a || a.querySelector('.pb-link')) continue;
    const b = Object.assign(document.createElement('a'), {className: 'pb-link', href: HASH + '?car=' + encodeURIComponent(card.dataset.carId), textContent: '출시가격표'});
    b.onclick = e => { if (e.ctrlKey || e.metaKey) return; e.preventDefault(); const c = stock().find(c => String(c.id) === card.dataset.carId); if (c) openCar(c); };
    a.append(b);
  }
}
const grid = $('grid');
if (grid) { buttons(document); new MutationObserver(() => buttons(grid)).observe(grid, {childList: true, subtree: true}); }
})();

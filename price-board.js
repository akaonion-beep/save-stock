/* 신차 가격표 게시판 (#pricelist) + 재고 카드의 '출시가격표' 버튼
   자료: data/price_index.json (scripts/build_price_index.py). 재고 페이지는 이 파일을 불러오기만 한다. */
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
.pb-go{display:flex;gap:6px;justify-content:flex-end}.pb-go a,.pb-go span{display:inline-flex;align-items:center;height:34px;border:1px solid #ddd;border-radius:8px;padding:0 11px;font-size:12.5px;font-weight:600;color:#333;text-decoration:none;white-space:nowrap;background:#fff}
.pb-go a.doc{border-color:#d9001b;color:#d9001b}.pb-go a:hover{border-color:#333}.pb-go span{border-style:dashed;color:#767676;font-weight:400}
.pb-more{grid-column:1/-1;font-size:12.5px;color:#555}.pb-more summary{cursor:pointer;color:#767676;width:max-content;padding:2px 0}.pb-more a{display:block;padding:4px 0;color:#333}
.pb-none{padding:26px 4px;color:#767676;line-height:1.7}.pb-all{display:block;margin:16px auto 0;border:1px solid #ccc;border-radius:999px;background:#fff;padding:9px 20px;font-size:13px;font-weight:700;color:#333}
#pboard .pb-note{margin-top:18px;font-size:12px;color:#767676;line-height:1.65}#pboard .pb-note a{color:#555}
.actions .pb-link{grid-column:1/-1}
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
<div class="pb-note"><span id="pbUpdated"></span>적용일은 다나와 자동차에 적힌 날짜예요. "가격표 보기"는 차프라이스의 글로 연결돼요. 가격표의 저작권은 각 제조사에 있어요.<span id="pbOld"></span></div></div>`;
document.head.append(Object.assign(document.createElement('style'), {textContent: css}));
main.prepend(el);
const $ = id => document.getElementById(id);

/* 메뉴: 예전 '차량 가격표'(등급별 기본가)는 게시판 안의 링크로 옮긴다 */
const link = Object.assign(document.createElement('a'), {href: HASH, textContent: '가격표'});
link.dataset.tool = 'pricelist';
const old = nav.querySelector('[data-tool="prices"]');
if (old) { old.replaceWith(link); $('pbOld').innerHTML = '<br><a href="#prices">등급별 기본가와 옵션값 보기</a>'; } else nav.append(link);

let D = null, busy = null, limit = 40, car = null;
const load = () => D ? Promise.resolve(D) : busy ||= fetch('data/price_index.json', {cache: 'no-cache'})
  .then(r => { if (!r.ok) throw Error(r.status); return r.json(); })
  .then(d => { D = d; $('pbUpdated').textContent = '마지막 확인 ' + dot(d.updated) + '. '; return d; })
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
  const has = t => m.rows.some(r => r.track === t), track = has(want) ? want : '기본';
  // 한 모델 안에 다른 차가 섞여 있으면(티볼리 에어, 볼트 EUV 등) 이름이 맞는 것만
  const kin = r => ['에어', 'EUV', '칸', '플러스', 'GT'].every(w => !m.rows.some(x => x.gen.includes(w)) || r.gen.includes(w) === c.name.includes(w));
  const past = m.rows.filter(r => r.track === track && r.dateStart <= reg && kin(r));
  const best = past.reduce((a, r) => !a || r.dateStart > a.dateStart ? r : a, null);
  const rows = past.filter(r => [y, y + 1].includes(parseInt(r.year)) || r === best);
  return {i, m, reg, y, best, rows, track};
}

/* ---- 화면 ---- */
function row(r, o = {}) {
  const [first, ...again] = r.chaprice, launch = r.type === '출시';
  const part = r.lineups.length && r.lineups.every(l => /하이루프|하이리무진|N ?라인/i.test(l)) && r.track === '기본' ? r.lineups.map(l => l.replace(/\s*\(.*?\)/g, '')).join(', ') : '';
  return `<div class="pb-row${launch ? ' launch' : ''}${o.hit ? ' hit' : ''}"><div class="pb-y"><b>${o.model ? esc(o.model) + ' ' : ''}${esc(r.year)}</b><small>${esc(r.gen)}</small></div>
<div class="pb-d"><b>${dot(r.dateStart)}</b><small>${launch ? '출시일' : '가격 적용일'}</small></div>
<div class="pb-tags"><i class="${launch ? 'new' : ''}">${esc(r.type)}</i><i>${r.track === 'HEV' ? '하이브리드' : esc(r.track)}</i>${o.hit ? '<i class="mine">등록일 기준</i>' : ''}${part ? '<small>' + esc(part) + '만 해당</small>' : ''}</div>
<div class="pb-go">${first ? `<a class="doc" href="${esc(first.url)}" target="_blank" rel="noopener noreferrer" title="${esc(first.title)}">가격표 보기↗</a>` : '<span>가격표 없음</span>'}<a href="${esc(r.danawaUrl)}" target="_blank" rel="noopener noreferrer">다나와 상세↗</a></div>
${again.length ? `<details class="pb-more"><summary>같은 가격 ${again.length}건</summary>${again.map(a => `<a href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">${esc(a.title)} ↗</a>`).join('')}</details>` : ''}</div>`;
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
    const p = pick(car), head = `<div class="pb-car"><b>${esc(car.plate)}</b> ${esc(car.name.trim())} ${esc(car.trim || '')} · ${esc(String(car.regDate).slice(0, 7))} 등록<button type="button" id="pbClear">차량 선택 해제</button>`;
    if (!p) { out.innerHTML = head + '</div><p class="pb-none">이 차종의 가격표는 아직 없어요.</p>'; return; }
    out.innerHTML = head + `<br>${p.rows.length ? `등록 연도(${p.y})와 다음 연도(${p.y + 1}) 연형 가운데 등록일까지 나온 가격표예요. 등록일에 가장 가까운 것에 표시했어요.` : ''}</div>`
      + (p.rows.length ? `<div class="pb-group">${esc(p.m.model)}</div>` + p.rows.map((r, i) => row(r, {hit: r === p.best}).replace('pb-row', 'pb-row' + (i ? '' : ' first'))).join('')
        : `<p class="pb-none">이 차는 2022년형보다 먼저 나온 가격표의 차예요.${old ? '<br><a href="#prices">예전 가격표 링크 보기</a>' : ''}</p>`)
      + `<button type="button" class="pb-all" id="pbWhole">${esc(p.m.model)} 가격표 전체 보기</button>`;
    $('pbWhole').onclick = () => { car = null; $('pbQ').value = ''; $('pbMaker').value = p.m.maker; options(); $('pbModel').value = p.i; options(); history.replaceState(null, '', HASH); draw(); };
    return;
  }
  const mk = $('pbMaker').value, sel = $('pbModel').value, yr = $('pbYear').value, q = norm($('pbQ').value);
  const rows = D.models.flatMap((m, i) => (!mk || m.maker === mk) && (!sel || String(i) === sel) ? m.rows.filter(r => !yr || r.year === yr)
    .filter(r => !q || norm(m.maker + m.model + m.chapriceSca + r.gen + r.year + (r.track === 'HEV' ? '하이브리드' : '') + r.chaprice.map(c => c.title).join('')).includes(q)).map(r => [m, r]) : []);
  if (!rows.length) { out.innerHTML = '<p class="pb-none">조건에 맞는 가격표가 없어요.</p>'; return; }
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
$('pbOut').addEventListener('click', e => { if (e.target.id === 'pbClear') { car = null; $('pbQ').value = ''; history.replaceState(null, '', HASH); draw(); } });

function sync() {
  const on = location.hash === HASH || location.hash.startsWith(HASH + '?');
  document.body.classList.toggle('pb-mode', on);
  link.classList.toggle('on', on || location.hash === '#prices');
  if (on) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
  if (!on) return;
  const id = new URLSearchParams(location.hash.split('?')[1] || '').get('car');
  load().then(d => { if (!d) return; init(); car = id ? stock().find(c => String(c.id) === id) || null : null; if (car) $('pbQ').value = ''; draw();
    const hit = car && el.querySelector('.pb-row.hit'); if (hit && innerWidth < 700) hit.scrollIntoView({block: 'center'}); else scrollTo(0, 0); });
}
addEventListener('hashchange', sync); sync();

/* ---- 재고 카드 버튼 ---- */
function buttons(root) {
  for (const card of root.querySelectorAll('article.card[data-car-id]')) {
    const a = card.querySelector('.actions'); if (!a || a.querySelector('.pb-link')) continue;
    const b = Object.assign(document.createElement('a'), {className: 'pb-link', href: HASH + '?car=' + encodeURIComponent(card.dataset.carId), textContent: '출시가격표'});
    a.append(b);
  }
}
const grid = $('grid');
if (grid) { buttons(document); new MutationObserver(() => buttons(grid)).observe(grid, {childList: true, subtree: true}); }
})();

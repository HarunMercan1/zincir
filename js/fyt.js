// FYT (Fiziki Yeterlilik Testi, erkek) puanı: MSB 2026 Muvazzaf Subay Temini, TABLO-5
// Mekik ve şınav 2 dakikalık tek set; koşu 400 m süre (saniye). Geçer puan 10.
const FYT_PASS = 10;
const FYT_TABLES = {
  // tekrar → puan (tablonun yukarıdan aşağıya hali; tablo dışı alt değerler aşağıda)
  sit: [[60,100],[59,97],[58,95],[57,92],[56,90],[55,87],[54,85],[53,82],[52,80],[51,77],[50,75],[49,72],[48,70],[47,67],[46,65],[45,62],[44,60],[43,57],[42,55],[41,52],
        [40,50],[39,47],[38,45],[37,42],[36,40],[35,37],[34,35],[33,32],[32,30],[31,27],[30,25],[29,22],[28,20],[27,17],[26,15],[25,12],[24,10],[23,7],[22,5],[21,2],[16,1]],
  push: [[55,100],[54,98],[53,96],[52,94],[51,92],[50,90],[49,88],[48,86],[47,84],[46,82],[45,80],[44,78],[43,76],[42,74],[41,72],[40,70],[39,68],[38,66],[37,64],[36,62],
        [35,60],[34,58],[33,56],[32,54],[31,52],[30,50],[29,48],[28,46],[27,44],[26,42],[25,40],[24,38],[23,36],[22,34],[21,32],[20,30],[19,28],[18,26],[17,24],[16,20],
        [15,18],[14,16],[13,14],[12,12],[11,10],[10,7],[9,4],[6,1]],
};
const FYT_NAME = {sit: 'Mekik', push: 'Şınav', run: '400 m koşu'};

// hangi FYT testine karşılık geliyor (id ya da ada göre); yoksa null
function fytKind(e) {
  if (!e) return null;
  const n = e.name.toLocaleLowerCase('tr');
  if (!e.timed && (e.id === 'push' || n.includes('şınav'))) return 'push';
  if (!e.timed && (e.id === 'sit' || n.includes('mekik'))) return 'sit';
  if (e.timed && n.includes('koşu')) return 'run';
  return null;
}

// puan: tekrar (mekik/şınav) ya da saniye (koşu)
function fytScore(kind, v) {
  if (kind === 'run') { v = Math.ceil(v); return v <= 70 ? 100 : v >= 90 ? 0 : 100 - (v - 70) * 5; }   // 1:10 = 100 … 1:30 = 0, her sn 5 puan; ara değer üst saniyeye
  const row = FYT_TABLES[kind].find(([r]) => v >= r);
  return row ? row[1] : 0;
}

// bir üst puan için gereken değer: {v, p} ya da tam puandaysa null
function fytNext(kind, v) {
  const p = fytScore(kind, v);
  if (p >= 100) return null;
  if (kind === 'run') { const t = Math.min(v - 1, 89); return {v: t, p: fytScore('run', t)}; }
  for (let x = v + 1; x <= 200; x++) { const q = fytScore(kind, x); if (q > p) return {v: x, p: q}; }
  return null;
}
// tam puan (100) için gereken değer
const fytMax = kind => kind === 'run' ? 70 : FYT_TABLES[kind][0][0];
const fytFmt = (kind, v) => kind === 'run' ? `${Math.floor(v / 60)}:${pad(v % 60)}` : `${v}`;
// puan rozeti rengi: geçmedi / geçti / iyi / tam
const fytCls = p => p >= 100 ? 'max' : p >= 70 ? 'good' : p >= FYT_PASS ? 'pass' : 'fail';

/* ================= FYT SEKMESİ ================= */
const FYT_ORDER = ['sit', 'push', 'run'];   // sınavdaki sıra
const FYT_IC = {sit: '🔄', push: '💪', run: '🏃'};
let fytCharts = [];

// bir testin kayıtlardan özeti
function fytInfo(kind) {
  const e = EXALL.find(x => fytKind(x) === kind);
  if (!e) return {kind, e: null};
  const pick = s => kind === 'run' ? Math.min(...s) : Math.max(...s);
  const ses = exDays(e.id).map(d => { const v = pick(Store.sets(d, e.id)); return {d, v, p: fytScore(kind, v)}; });
  if (!ses.length) return {kind, e, ses};
  const best = ses.reduce((a, b) => (kind === 'run' ? b.v < a.v : b.v > a.v) ? b : a);
  const last = ses[ses.length - 1];
  // gidiş: son 30 gündeki antrenmanların en iyi setine doğru çizgi → tam puana kaç gün
  const t = today(), rec = ses.filter(x => diffDays(x.d, t) <= 30);
  let eta = null;
  if (rec.length >= 4 && best.p < 100) {
    const xs = rec.map(x => diffDays(rec[0].d, x.d)), ys = rec.map(x => x.v), mx = avg(xs), my = avg(ys);
    const den = sum(xs.map(x => (x - mx) ** 2)), m = den ? sum(xs.map((x, i) => (x - mx) * (ys[i] - my))) / den : 0;
    const gain = kind === 'run' ? -m : m;   // koşuda süre düşmeli
    if (gain > 0.02) { const days = Math.ceil(Math.abs(fytMax(kind) - best.v) / gain); if (days <= 365) eta = {days, perWeek: gain * 7}; }
  }
  return {kind, e, ses, best, last, eta};
}

function renderFyt(el) {
  fytCharts.forEach(c => c.destroy()); fytCharts = [];
  const info = FYT_ORDER.map(fytInfo), has = info.filter(i => i.best);
  // FYT notu = girilen testlerin puan ortalaması (eşit ağırlık)
  const tot = sum(has.map(i => i.best.p)), note = has.length ? Math.round(tot / has.length * 10) / 10 : 0, passN = has.filter(i => i.best.p >= FYT_PASS).length;
  const missing = info.filter(i => !i.e);
  el.innerHTML = `
  <div class="card fyt-hero">
    <div class="fh-score"><span>FYT notun (en iyi setlerinle)</span><b>${String(note).replace('.', ',')}</b><small>/ 100</small>
      <em>${has.length ? `(${has.map(i => i.best.p).join(' + ')}) ÷ ${has.length}${has.length < 3 ? ` · sadece kaydı olan ${has.length} test` : ''}` : 'henüz kayıt yok'}</em></div>
    <div class="fh-tests">${info.map(i => `<div class="fh-t ${i.best ? fytCls(i.best.p) : 'none'}"><span>${FYT_IC[i.kind]} ${FYT_NAME[i.kind]}</span><b>${i.best ? i.best.p : '—'}</b></div>`).join('')}</div>
    <div class="fh-pass ${passN >= 2 ? 'ok' : 'no'}">${passN >= 2 ? `✓ Şu anki derecelerinle FYT'yi geçiyorsun (${passN}/3 test barajın üstünde)` : `✗ Geçmek için 3 testin en az 2'sinde ${FYT_PASS}+ puan lazım (şu an ${passN}/3)`}</div>
  </div>

  <div class="fyt-cards">${info.map(fytCardHTML).join('')}</div>

  ${has.length ? `<h2>Gidişat</h2>
  <div class="card chc"><p class="how">Her nokta o antrenmandaki en iyi setinin FYT puanı. Kırmızı kesik çizgi geçme barajı (${FYT_PASS}).</p>
    <div class="ch h300"><div class="chi"><canvas id="cFyt"></canvas></div></div></div>` : ''}

  <h2>Kurallar</h2>
  <div class="card fyt-rules">
    <p>⏱ Mekik ve şınav <b>2 dakika</b>, tek set. Buradaki puan en iyi setine göre hesaplanıyor; gerçeğe en yakın sonuç için arada bir 2 dakikalık deneme seti gir.</p>
    <p>📋 Sıra: mekik → şınav → 400 m koşu. Bir testi geçmek için en az <b>${FYT_PASS} puan</b>, FYT'yi geçmek için 3 testin <b>en az 2'si</b>. İki testten kalan sonrakine giremez.</p>
    <p>🔁 Kalınan testte 1 kez itiraz/tekrar hakkı var. 0 ile −15°C arasında koşu derecesinden 2 sn düşülür.</p>
    <p>🧮 FYT notu = girilen testlerin ortalaması, hepsi eşit ağırlıkta (üçü de girildiyse her biri <b>%33,3</b>).</p>
    <p>📊 FYT sıralama puanının <b>%10</b>'u (KPSS %65, mülakat %25).</p>
    ${missing.length ? `<p class="muted">${missing.map(i => FYT_NAME[i.kind]).join(', ')} için hareket yok. ${missing.some(i => i.kind === 'run') ? '400 m koşuyu takip etmek için "Hareketleri düzenle"den adında <b>koşu</b> geçen, <b>süre (saniye)</b> birimli bir hareket ekle.' : ''}</p>` : ''}
  </div>`;

  if (!has.length || !window.Chart) return;
  const days = [...new Set(has.flatMap(i => i.ses.map(x => x.d)))].sort();
  const COL = {sit: '#34d399', push: '#f472b6', run: '#fbbf24'};
  const ds = has.map(i => { const m = Object.fromEntries(i.ses.map(x => [x.d, x.p]));
    return {label: FYT_NAME[i.kind], data: days.map(d => m[d] ?? null), borderColor: i.e.color || COL[i.kind], backgroundColor: i.e.color || COL[i.kind],
      spanGaps: true, tension: .3, borderWidth: 3, pointRadius: 4}; });
  ds.push({label: 'Baraj', data: days.map(() => FYT_PASS), borderColor: '#fb7185', borderDash: [5, 5], borderWidth: 1.5, pointRadius: 0});
  fytCharts.push(new Chart(document.getElementById('cFyt'), {type: 'line', data: {labels: days.map(fmtD), datasets: ds},
    options: {interaction: {intersect: false, mode: 'index'}, plugins: {legend: {position: 'bottom'}, tooltip: {callbacks: {label: c => `${c.dataset.label}: ${c.raw === null ? '—' : c.raw + ' puan'}`}}},
      scales: {x: {grid: {display: false}, ticks: {maxTicksLimit: 8}}, y: {min: 0, max: 100, ticks: {stepSize: 20}, title: {display: true, text: 'puan'}}}}}));
}

function fytCardHTML(i) {
  const k = i.kind, u = k === 'run' ? '' : ' tekrar', nm = `${FYT_IC[k]} ${FYT_NAME[k]}`;
  if (!i.e) return `<div class="card fyt-card off"><div class="fc-h">${nm}</div><p class="muted">Bu test için hareket yok.</p></div>`;
  if (!i.best) return `<div class="card fyt-card off" style="--c:${i.e.color}"><div class="fc-h">${nm}</div><p class="muted">Henüz kayıt yok. ${i.e.name} setlerini girince puanın burada çıkar.</p></div>`;
  const b = i.best, nx = fytNext(k, b.v), lastDiff = i.last.d !== b.d;
  const need = k === 'run' ? b.v - fytMax(k) : fytMax(k) - b.v;
  return `<div class="card fyt-card" style="--c:${i.e.color}">
    <div class="fc-h">${nm}<span class="fyt-b big ${fytCls(b.p)}">${b.p}</span></div>
    <div class="fc-best">En iyi: <b>${fytFmt(k, b.v)}${u}</b> <small>${fmtD(b.d)}</small></div>
    <div class="fc-bar"><i style="width:${b.p}%"></i><span style="left:${FYT_PASS}%"></span></div>
    <div class="fc-rows">
      ${b.p >= 100 ? '<div>🏅 <b>Tam puan!</b> Bunu koru.</div>' : `<div>🎯 100 puan için <b>${fytFmt(k, fytMax(k))}${u}</b> · ${k === 'run' ? `${need} sn daha hızlı` : `${need} tekrar daha`}</div>`}
      ${nx && nx.p < 100 ? `<div>⬆ Sıradaki: <b>${fytFmt(k, nx.v)}${u}</b> = ${nx.p} puan</div>` : ''}
      ${lastDiff ? `<div>🕑 Son antrenman (${fmtD(i.last.d)}): ${fytFmt(k, i.last.v)}${u} = ${i.last.p} puan</div>` : ''}
      ${i.eta ? `<div>📈 Bu gidişle (haftada ~${i.eta.perWeek.toFixed(1)}${k === 'run' ? ' sn' : u}) tam puan <b>${fmtD(addDays(today(), i.eta.days))}</b> civarı</div>` : ''}
    </div>
  </div>`;
}

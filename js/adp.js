// ADP (Aday Değerlendirme Puanı): MSB 2026 Muvazzaf Subay Temini Kılavuzu md. 2.e.(4), 2.f.(1)
// ADP = KPSS × 0,65 + FYT × 0,10 + Mülakat × 0,25 (+ ek puan)
const ADP_KEY = 'zincir-adp';
const ADP_W = {kpss: .65, fyt: .10, mul: .25};
const MUL_PASS = 70;
const ADP = {kpss: 88.55, mul: null, est: 70, ask: 0, kom: false};   // mul: gerçek mülakat (girilmediyse null)
try { Object.assign(ADP, JSON.parse(localStorage.getItem(ADP_KEY) || '{}')); } catch (e) {}
const adpSave = () => { if (!DEMO) try { localStorage.setItem(ADP_KEY, JSON.stringify(ADP)); } catch (e) {} };

const fmt2 = v => (Math.round(v * 100) / 100).toFixed(2).replace('.', ',');
const adpEk = () => (ADP.ask === 12 ? 3 : ADP.ask === 6 ? 1 : 0) + (ADP.kom ? 5 : 0);
const adpCalc = (fyt, mul) => ADP.kpss * ADP_W.kpss + fyt * ADP_W.fyt + mul * ADP_W.mul + adpEk();

// en iyi setlerden FYT notu (girilen testlerin ortalaması)
function fytNow() {
  const info = FYT_ORDER.map(fytInfo), has = info.filter(i => i.best);
  return {info, has, fyt: has.length ? sum(has.map(i => i.best.p)) / has.length : 0, passN: has.filter(i => i.best.p >= FYT_PASS).length};
}

function renderAdp(el) {
  const F = fytNow(), real = ADP.mul !== null && ADP.mul !== '', mul = real ? +ADP.mul : +ADP.est;
  const kC = ADP.kpss * ADP_W.kpss, fC = F.fyt * ADP_W.fyt, mC = mul * ADP_W.mul, ek = adpEk(), adp = kC + fC + mC + ek;
  const warn = [];
  if (F.has.length && F.passN < 2) warn.push(`FYT'den kalıyorsun: 3 testin en az 2'sinde ${FYT_PASS}+ puan lazım (şu an ${F.passN}).`);
  if (!F.has.length) warn.push('Henüz mekik/şınav/koşu kaydı yok; FYT 0 sayıldı.');
  if (mul < MUL_PASS) warn.push(`Mülakat barajı ${MUL_PASS}. ${real ? 'Girdiğin' : 'Tahmini'} mülakat (${mul}) barajın altında.`);
  const bar = (v, max, c) => `<div class="ad-bar"><i style="width:${Math.min(100, v / max * 100)}%;background:${c}"></i></div>`;
  const SC = [100, 95, 90, 85, 80, 75, 70];
  if (!SC.includes(mul)) SC.push(mul);
  SC.sort((a, b) => b - a);

  el.innerHTML = `
  <div class="card ad-hero">
    <span class="ad-l">Aday Değerlendirme Puanın ${real ? '' : '<em class="ad-tag">tahmini</em>'}</span>
    <b class="ad-v">${fmt2(adp)}</b>
    <small>${real ? `mülakat ${mul} ile` : `mülakat tahmini ${mul} ile · gerçek puanı girince tahmin kalkar`}</small>
  </div>
  ${warn.length ? `<div class="ad-warn">${warn.map(w => `<p>⚠ ${w}</p>`).join('')}</div>` : ''}

  <h2>Katkılar</h2>
  <div class="card ad-parts">
    <div class="ad-p"><span>📘 KPSS P3 <small>${fmt2(ADP.kpss)} × 0,65</small></span><b>${fmt2(kC)}</b><em>/ 65</em>${bar(kC, 65, '#60a5fa')}</div>
    <div class="ad-p"><span>🎯 FYT <small>${fmt2(F.fyt)} × 0,10</small></span><b>${fmt2(fC)}</b><em>/ 10</em>${bar(fC, 10, '#34d399')}
      <div class="ad-fyt">${F.info.map(i => `<span>${FYT_IC[i.kind]} ${FYT_NAME[i.kind]} <b class="fyt-c ${i.best ? fytCls(i.best.p) : ''}">${i.best ? i.best.p : '—'}</b></span>`).join('')}</div></div>
    <div class="ad-p"><span>🗣 Mülakat <small>${mul} × 0,25${real ? '' : ' (tahmini)'}</small></span><b>${fmt2(mC)}</b><em>/ 25</em>${bar(mC, 25, '#f472b6')}</div>
    ${ek ? `<div class="ad-p"><span>⭐ Ek puan <small>${[ADP.ask ? `askerlik ${ADP.ask} ay` : '', ADP.kom ? 'komando' : ''].filter(Boolean).join(' + ')}</small></span><b>+${ek}</b><em></em></div>` : ''}
    <div class="ad-p ad-sum"><span>Toplam ADP</span><b>${fmt2(adp)}</b><em>/ ${100 + ek}</em></div>
  </div>

  <h2>Mülakat senaryoları</h2>
  <div class="card tbl-wrap"><p class="how" style="padding:8px 4px 0">KPSS ve FYT'n sabitken mülakattan alacağın puana göre ADP. Son sütun: FYT'ni 100'e çıkarırsan.</p>
    <table class="tbl ad-tbl"><thead><tr><th>Mülakat</th><th>Katkı</th><th>ADP</th><th>FYT 100 ile<br><small class="up">+${fmt2((100 - F.fyt) * ADP_W.fyt)}</small></th></tr></thead>
    <tbody>${SC.map(m => `<tr class="${m === mul ? 'cur' : ''} ${m < MUL_PASS ? 'ad-fail' : ''}"><td><b>${m}</b>${m === mul ? ' ◀' : ''}</td><td>${fmt2(m * ADP_W.mul)}</td>
      <td><b>${fmt2(adpCalc(F.fyt, m))}</b></td><td>${fmt2(adpCalc(100, m))}</td></tr>`).join('')}</tbody></table>
    <p class="how" style="padding:4px">Mülakatta her 1 puan ADP'ye <b>+0,25</b>, FYT'de her 1 puan <b>+0,10</b> katar. FYT'deki 10 puan = mülakattaki 4 puan.</p></div>

  <h2>Bilgilerin</h2>
  <form class="card ad-form" id="adForm" onsubmit="return false">
    <label>KPSS P3 puanı <input name="kpss" type="number" step="0.001" min="0" max="100" value="${ADP.kpss}"></label>
    <label>Mülakat puanı (açıklanınca gir) <input name="mul" type="number" step="0.01" min="0" max="100" placeholder="henüz yok" value="${real ? ADP.mul : ''}"></label>
    <label class="${real ? 'off' : ''}">Tahmini mülakat: <b id="adEstV">${ADP.est}</b><input name="est" type="range" min="50" max="100" step="1" value="${ADP.est}"></label>
    <label>Askerlik <select name="ask"><option value="0" ${!ADP.ask ? 'selected' : ''}>Yok</option><option value="6" ${ADP.ask === 6 ? 'selected' : ''}>6 ay (+1)</option><option value="12" ${ADP.ask === 12 ? 'selected' : ''}>12 ay (+3)</option></select></label>
    <label class="ad-chk"><input name="kom" type="checkbox" ${ADP.kom ? 'checked' : ''}> Komando kursu (+5)</label>
    <small class="muted">Bu bilgiler sadece bu cihazda saklanır. FYT puanların antrenman kayıtlarındaki en iyi setlerinden gelir.</small>
  </form>`;

  const f = el.querySelector('#adForm');
  f.elements.est.oninput = () => { el.querySelector('#adEstV').textContent = f.elements.est.value; };
  f.onchange = () => {
    const k = parseFloat(f.elements.kpss.value);
    ADP.kpss = k >= 0 && k <= 100 ? k : 88.55;
    const m = f.elements.mul.value.trim();
    ADP.mul = m === '' ? null : Math.max(0, Math.min(100, parseFloat(m))) || 0;
    ADP.est = +f.elements.est.value; ADP.ask = +f.elements.ask.value; ADP.kom = f.elements.kom.checked;
    adpSave(); const y = window.scrollY; renderAdp(el); window.scrollTo(0, y);
  };
}

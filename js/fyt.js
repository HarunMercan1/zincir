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
  if (kind === 'run') return v <= 70 ? 100 : v >= 90 ? 0 : 100 - (v - 70) * 5;   // 1:10 = 100 … 1:30 = 0, her sn 5 puan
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

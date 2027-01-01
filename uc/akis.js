// Geldim Bile: 3B sahneleri sayfanin kaydirmasina baglar. Tek tuval vardir; en cok gorunen pencereye tasinir.
// site.js ilk dokunusta yukler. Burasi calismazsa pencerelerde ilk karenin resmi durur, yazilar yine gelir.
import { Cizici, kis } from './dunya.js';
import { garaj, yukle } from './sahneler.js';

const YOL = new URL('.', import.meta.url).href, { min, max, sqrt, round, exp, abs } = Math;
const tel = matchMedia('(pointer:coarse)').matches, TAVAN = tel ? 1.35e6 : 2.9e6; // piksel tavani
const tuval = document.createElement('canvas'); tuval.className = 'canli';
const c = new Cizici(tuval, { kalite: tel ? 1 : 2 });
await c.hazir();

/** pencere ilerlemesi: pencere ekrana girerken baslar, cikarken biter */
export const ilerle = (r, vh) => kis((vh * .32 - r.top) / (r.height - vh + vh * .5));

const P = [...document.querySelectorAll('.yolculuk')].map(el => ({ el, yer: el.querySelector('.tuval'), ad: el.dataset.sahne, p: 0, t: 0, yakin: 0 }));
const podyum = document.querySelector('.podyum'), resim = podyum?.querySelector('img');
if (podyum) P.push({ el: podyum, yer: podyum, ad: 'garaj', garaj: true, p: 0, t: 0, yakin: 0, aci: 0, hiz: 0, gel: 1 });

let etkin = null, istek = 0, son = 0, kipir = -1e9, olcek = 1, sayac = 0, toplam = 0, yavas = 0, tavan = 1, iyi = 0, sert = 0, isinma = 2, koptu = false;
/** pil tasarrufunda tarayici kareyi 33 ms'ye sabitler; bu yavaslik degildir, cozunurluk dusurmek ise yaramaz. Bostaki kare araligindan anlasilir */
let sinir = 25; { let a = 0; const l = [], say = z => { if (a) l.push(z - a); a = z; if (l.length < 13) requestAnimationFrame(say); else { const o = l.sort((x, y) => x - y)[6]; if (o > 30 && o < 36) sinir = 42; } }; requestAnimationFrame(say); }
const G = podyum && garaj(c, YOL), secili = () => document.querySelector('input[name=motor]:checked')?.value || 'kurye125';

const indir = async w => {
  if (w.durum) return; w.durum = 'iniyor';
  try {
    if (w.garaj) { const id = secili(); await G.al(id); w.id = id; w.gel = 0; podyum.classList.add('uclu-b'); } else w.ciz = await yukle(c, w.ad, YOL);
    w.durum = 'hazir'; w.yeni = true; iste();
  } catch (e) { w.durum = ''; w.hata = (w.hata || 0) + 1; w.yakin = Infinity; if (w.hata < 3) setTimeout(() => { w.yakin = 0; iste(); }, 4000); else console.warn('3B sahne acilmadi:', w.ad, e); }
};

/** garajda secim degisince yeni motor iner, donerek gelir */
document.querySelector('.secici')?.addEventListener('change', async () => { const w = P.at(-1); if (!w.garaj || !w.durum) return; const id = secili(); try { await G.al(id); if (id === secili() && w.id !== id) { w.id = id; w.gel = w.aci = w.hiz = 0; kipir = performance.now(); iste(); } } catch {} });
document.querySelector('#motor-ok')?.addEventListener('click', () => document.querySelector('.secici')?.dispatchEvent(new Event('change')));

/** surukleyerek cevirme */
if (podyum) {
  let x = 0, tut = false; const w = P.at(-1);
  podyum.addEventListener('pointerdown', e => { if (e.button || w.durum !== 'hazir') return; tut = true; x = e.clientX; w.hiz = 0; podyum.setPointerCapture(e.pointerId); podyum.classList.add('tut'); });
  podyum.addEventListener('pointermove', e => { if (!tut) return; const d = (e.clientX - x) * .009; x = e.clientX; w.aci += d; w.hiz = w.hiz * .5 + d * 30; kipir = performance.now(); iste(); });
  for (const o of ['pointerup', 'pointercancel']) podyum.addEventListener(o, () => { if (tut) podyum.classList.add('cevrildi'); tut = false; podyum.classList.remove('tut'); kipir = performance.now(); iste(); });
}

const boyla = w => {
  const r = w.yer.getBoundingClientRect(), g = w.garaj ? 1.16 : 1, W = r.width * g, H = r.height * g, o = min(devicePixelRatio || 1, sqrt(TAVAN / (W * H))) * olcek, a = max(2, round(W * o)), b = max(2, round(H * o));
  if (tuval.width !== a || tuval.height !== b) { tuval.width = a; tuval.height = b; }
};
const cizim = w => {
  const oran = tuval.width / tuval.height, k = w.garaj ? G.kare(w.id, w.don, w.y, w.t, oran) : w.ciz(w.p, w.t, oran); c.ciz(k.s, k.k, [0, 0, tuval.width, tuval.height]);
};
/** tuval baska pencereye gecerken eskisinde son karenin kopyasi kalir */
const birak = w => {
  if (w.garaj) { podyum.classList.remove('acik'); return; }
  cizim(w); const k = w.kopya ||= document.createElement('canvas'), o = min(1, 900 / max(tuval.width, tuval.height)); k.className = 'kopya'; k.width = round(tuval.width * o); k.height = round(tuval.height * o); k.getContext('2d').drawImage(tuval, 0, 0, k.width, k.height); w.yer.append(k);
};

/** cihaz yetismiyor ya da ekran karti birakti: resimlere don, sayfa aynen surer */
const kapat = w => { if (w) birak(w); koptu = true; etkin = null; tuval.remove(); podyum?.classList.remove('acik', 'uclu-b'); };

const kare = z => {
  istek = 0; if (koptu || document.hidden) { son = 0; return; }
  const dt = min(.05, max(.001, (z - son) / 1000)), vh = innerHeight; let en = null, ea = 0, sonra = false;
  for (const w of P) {
    const r = w.el.getBoundingClientRect(), a = min(vh, r.bottom) - max(0, r.top); w.r = r;
    // yaklasinca indir; hizla gecilen pencere icin indirme baslamaz
    if (!w.durum && r.top < vh * 1.9 && r.bottom > -vh * .9) { w.yakin += a > 0 ? dt * 3 : dt; if (w.yakin > .22) indir(w); else sonra = true; } 
    if (a > (w === etkin ? 0 : 40) && w.durum === 'hazir' && (a > ea || (w === etkin && a > ea * .8 && !w.garaj))) { en = w; ea = a; }
  }
  if (en !== etkin) {
    if (etkin) birak(etkin); etkin = en;
    if (en) { tuval.classList.remove('acik'); en.yer.append(tuval); boyla(en); en.sil = true; isinma = 2; sayac = toplam = 0; if (!en.garaj) { const q = ilerle(en.r, vh); if (abs(q - en.p) > .2) en.p = q; } } else tuval.remove();
  }
  if (!en) { if (sonra) iste(); son = z; return; }
  const hedef = en.garaj ? kis((vh - en.r.top) / (vh + en.r.height)) : ilerle(en.r, vh), once = en.p, fark = hedef - en.p;
  en.p += fark * (1 - exp(-dt * 9)); if (abs(fark) < 2e-5) en.p = hedef;
  // zaman, kaydirma durduktan sonra 4 saniyede yavaslayip durur
  const dur = (z - kipir) / 1000, canli = 1 - kis((dur - 2.5) / 1.5); en.t += dt * canli;
  if (en.garaj) { en.hiz *= exp(-dt * 3); if (!podyum.classList.contains('tut')) en.aci += en.hiz * dt; en.gel = min(1, en.gel + dt * 1.25); const g = 1 - (1 - en.gel) ** 3; en.don = en.aci + (en.p - .5) * 1.5 - (1 - g) * 2.6; en.y = (1 - g) * .22; }
  // ekran karti yetismiyorsa cozunurlugu dusur, rahatlayinca geri yukselt; yetismedigi gorulen boy yeniden denenmez, sahne acilirkenki takilma sayilmaz
  if (son) { toplam += min(z - son, 400); if (++sayac >= 24 || (sayac >= 8 && toplam > 640)) { const o = toplam / sayac; sayac = toplam = 0; 
    if (o <= sinir) { isinma = yavas = 0; if (olcek < tavan && ++iyi > 3) { iyi = 0; olcek = min(tavan, olcek / .84); } }
    else if (isinma > 0) isinma--;
    else if (olcek > .5) { iyi = 0; olcek = max(.5, olcek * (o > 70 ? .6 : .84)); if (o < 70 || ++sert > 1) tavan = olcek; }
    else if (o < 36 && o > 30 && sinir < 42) { sinir = 42; olcek = tavan = 1; }
    else if (o > 70 && ++yavas > 1) { kapat(en); return; }
  } } else sayac = toplam = 0;
  boyla(en); cizim(en); son = z;
  if (!tuval.classList.contains('acik')) { tuval.classList.add('acik'); if (en.garaj) podyum.classList.add('acik'); if (en.kopya) setTimeout(() => etkin === en && en.kopya.remove(), 400); }
  if (canli > 0 || abs(hedef - en.p) > 1e-4 || (en.garaj && (en.gel < 1 || abs(en.hiz) > .01)) || sonra) iste(); else { son = 0; }
};
const iste = () => { istek ||= requestAnimationFrame(kare); };
const uyan = () => { kipir = performance.now(); iste(); };
addEventListener('scroll', uyan, { passive: true }); addEventListener('resize', uyan); document.addEventListener('visibilitychange', uyan);
tuval.addEventListener('webglcontextlost', e => { e.preventDefault(); kapat(); });
uyan();

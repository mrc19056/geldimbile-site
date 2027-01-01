// Geldim Bile: kaydirma sahneleri. Her sahne {paket, kur(c, v)} ; kur -> (p, t, oran) => {s, k}
// p: sahnedeki ilerleme 0..1, t: saniye, oran: en / boy
import { kis, ara, yum, ara3, birim, carp, tasi, donX, donY, donZ, yer, motorGrup } from './dunya.js';
const { sin, cos, tan, atan, tanh, PI, abs, min, max, floor, ceil, hypot, atan2 } = Math;

/* ---------- ortak ---------- */
const zar = t => () => (t = (Math.imul(t, 1664525) + 1013904223) >>> 0) / 4294967296;
/** anahtar kareler: [[p, [..sayilar]], ...] arasinda yumusak gecis (Catmull-Rom, p'ye gore olcekli) */
const egri = (K, p) => {
  const n = K.length; if (p <= K[0][0]) return K[0][1].slice(); if (p >= K[n - 1][0]) return K[n - 1][1].slice();
  let i = 0; while (K[i + 1][0] < p) i++;
  const [p1, a] = K[i], [p2, b] = K[i + 1], h = p2 - p1, t = (p - p1) / h, t2 = t * t, t3 = t2 * t;
  const e = (j, q) => j <= 0 || j >= n - 1 ? 0 : (() => { const u = K[j + 1][1][q] - K[j][1][q], v = K[j][1][q] - K[j - 1][1][q]; return u * v <= 0 ? 0 : (K[j + 1][1][q] - K[j - 1][1][q]) / (K[j + 1][0] - K[j - 1][0]); })();
  return a.map((x, q) => (2 * t3 - 3 * t2 + 1) * x + (t3 - 2 * t2 + t) * h * e(i, q) + (-2 * t3 + 3 * t2) * b[q] + (t3 - t2) * h * e(i + 1, q));
};
/** yol: bas(s) = yon acisi (sola +). yol(s, u, y) -> {x, y, z, a}; u saga + */
const yolYap = (bas, s0, s1) => {
  const n = ceil(s1 - s0), X = new Float32Array(n + 1), Z = new Float32Array(n + 1); let x = 0, z = 0;
  for (let i = 0; i <= n; i++) { X[i] = x; Z[i] = z; const a = bas(s0 + i + .5); x -= sin(a); z -= cos(a); }
  const o = -s0, ox = X[o], oz = Z[o], f = (s, u = 0, y = 0) => { let t = kis(s - s0, 0, n - 1e-3); const i = t | 0, a = bas(s); t -= i; return { x: ara(X[i], X[i + 1], t) - ox + cos(a) * u, y, z: ara(Z[i], Z[i + 1], t) - oz - sin(a) * u, a }; };
  f.m = (s, u = 0, y = 0, da = 0, o = 1) => { const q = f(s, u, y); return yer(q.x, y, q.z, q.a + da, o); };
  f.p = (s, u = 0, y = 0) => { const q = f(s, u, y); return [q.x, y, q.z]; }; f.bas = bas; return f;
};
/** yol boyunca kesit serer. kesit: [u0, y0, u1, y1, [r,g,b], sinif, ao0, ao1] */
const serit = (c, yol, s0, s1, ds, kesit) => {
  const R = [], I = [], n = ceil((s1 - s0) / ds);
  for (const [u0, y0, u1, y1, r, m, a0 = 1, a1 = a0] of kesit) {
    const b = R.length, L = hypot(u1 - u0, y1 - y0), nu = -(y1 - y0) / L, ny = (u1 - u0) / L;
    for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n, a = yol.bas(s), N = [cos(a) * nu, ny, -sin(a) * nu]; R.push([...yol.p(s, u0, y0), ...N, ...r, m, a0, u0 / 64 + .5, (s - s0) / 512], [...yol.p(s, u1, y1), ...N, ...r, m, a1, u1 / 64 + .5, (s - s0) / 512]); if (i < n) { const k = b + i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  }
  return c.elde(R, I);
};
/** yola yatik dortgen: [s, u, boy(s), en(u), renk] */
const yama = (c, yol, l, y = .02, m = 0) => { const R = [], I = []; for (const [s, u, b, e, r] of l) { const k = R.length; for (const [i, j] of [[0, -1], [0, 1], [1, -1], [1, 1]]) R.push([...yol.p(s + i * b, u + j * e / 2, y), 0, 1, 0, ...r, m]); I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } return c.elde(R, I); };
const nokta = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
const yonu = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2], m[1] * p[0] + m[5] * p[1] + m[9] * p[2], m[2] * p[0] + m[6] * p[1] + m[10] * p[2]];
/** Dik ekranda ozne daha uzaktan ve daha yukarida durur: kart altta */
const cerceve = (oran, f) => { const d = kis((1.5 - oran) / .95); return { dik: d, f: f * ara(1, 1.34, d), u: ara(1, 1.12, d), kx: ara(.24, 0, d), ky: ara(.06, .22, d) }; };

/** konu kadrajdan tasmasin: bakisi, konu yatayda yarim genisligin belli bir payi icinde kalacak kadar cevirir; v: asagi kacmasin diye egme payi */
const kadraj = (e, h, b, ce, oran, w = 1, v = 0) => {
  const x = h[0] - e[0], z = h[2] - e[2], a = atan2(b[0] - e[0], b[2] - e[2]) - atan2(x, z), d = atan2(sin(a), cos(a)), s = atan(tan(ce.f / 2) * oran) * ara(.62, .34, ce.dik), k = (d - s * tanh(d / s)) * w, c = cos(k), q = sin(k);
  const r = hypot(x, z), g = atan2(h[1] - e[1], r), f = g - atan2(b[1] + .85 - e[1], hypot(b[0] - e[0], b[2] - e[2])), n = atan(tan(ce.f / 2) * ara(.34, .5, ce.dik));
  return [e[0] + x * c + z * q, v && f > 0 ? e[1] + r * tan(g - (f - n * tanh(f / n)) * v) : h[1], e[2] + z * c - x * q];
};

const TURUNCU = [.92, .17, .012, 0];
/** kutulardan mesh: [merkez, yari boy, renk, sinif] */
const kutular = (c, L) => {
  const R = [], I = []; for (const [a, b, r, m = 0] of L) for (const [n, u, v] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]]) { const k = R.length; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) R.push([...[0, 1, 2].map(q => a[q] + b[q] * (n[q] + u[q] * s + v[q] * t)), ...n, ...r, m]); I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  return c.elde(R, I);
};
/** kuryenin elindeki paket: sari karton, lacivert bant */
const paketYap = c => kutular(c, [[[0, 0, 0], [.17, .11, .14], [1, .74, .2]], [[0, 0, 0], [.035, .1115, .1415], [.06, .11, .2], 1], [[.1, .0, 0], [.03, .05, .1412], [1, .97, .9]]]);

/* ---------- 1. sehir: bir siparis, bastan sona ---------- */
const sehir = {
  paket: { kurye: 'kurye125.bin', sehir: 'sehir.bin', insan: 'insan.bin' }, doku: { kurye: 'kurye.webp', sehir: 'sehir.webp', agac: 'agac.webp', musteri: 'musteri.webp' },
  kur(c, { kurye, sehir: P, insan, dk }) {
    const bas = s => .5 * yum(70, 128, s) - .78 * yum(150, 215, s), yol = yolYap(bas, -70, 380), M = P.m, K = P.kutu, N = [], r = zar(7);
    // yol, bordur, kaldirim, arka zemin
    const asf = [.25, .25, .28], bor = [.62, .60, .57], kal = [.50, .47, .45], ark = [.30, .28, .28];
    N.push(c.nesne(serit(c, yol, -70, 380, 3, [[-5.7, 0, 5.7, 0, asf, 16], [5.7, 0, 5.7, .15, bor, 0], [5.7, .15, 6, .15, bor, 0], [6, .15, 10.6, .15, kal, 20, 1, .62], [10.6, .15, 46, .15, ark, 0, .5, .5], [-5.7, .15, -5.7, 0, bor, 0], [-6, .15, -5.7, .15, bor, 0], [-10.6, .15, -6, .15, kal, 20, .62, 1], [-46, .15, -10.6, .15, ark, 0, .5, .5]]), [birim()], { golge: false, durgun: true }));
    const cz = [.66, .64, .6]; N.push(c.nesne(yama(c, yol, [26, 196].flatMap(s => Array.from({ length: 11 }, (_, i) => [s, -5 + i, 3.4, .5, cz]))), [birim()], { golge: false, durgun: true }));
    // binalar: on yuzleri yola bakar
    const yerlesim = {}, koy = (ad, m, rs) => { const o = yerlesim[ad] ||= { ms: [], rs: [] }; o.ms.push(m); o.rs.push(rs || [1, 1, 1, 0]); };
    const dizi = (yan, s, l) => { for (const a of l) { if (typeof a === 'number') { s += a; continue; } const k = K[a], w = k[3] - k[0], d = -k[2]; koy(a, yol.m(s + w / 2, yan * (10.6 + d), .15, yan * PI / 2)); s += w + .35; } return s; };
    dizi(1, -62.6, ['apt_c', 'kofte', 'bina3', 'sari', 'fast_a', 'fast_b', 'turuncu', 'eski_b', 15, 'market', 'kebap', 'tugla', 'corba', 'apt_b', 'sari', 'fast_c', 'apt_c', 'eski_b', 'kebap', 'manti']); dizi(1, 201, ['eski_b', 'corba', 'bina3', 'sari', 'apt_a', 'bina3', 'turuncu', 'tugla', 'apt_b', 'market', 'apt_c']);
    dizi(-1, -60, ['apt_b', 'corba', 'fast_c', 'eski_b', 'manti', 'kofte', 'sari', 15, 'fast_b', 'bina3', 22, 'kebap', 'apt_c', 'manti', 'turuncu', 'sari', 'market', 'corba', 'apt_b', 'tugla', 'fast_c', 'apt_a', 'kofte', 'market', 'apt_c', 'tugla']);
    koy('cami', yol.m(97, -46, .15, -PI / 2)); koy('apt_b', yol.m(192.6, 38, .15, PI / 2)); koy('kebap', yol.m(68, -38, .15, -PI / 2)); koy('turuncu', yol.m(24, -36, .15, -PI / 2)); koy('tugla', yol.m(39.4, 38, .15, PI / 2));
    // sokak esyasi
    for (let s = -52; s < 330; s += 13) for (const y of [-1, 1]) { const q = s + (y > 0 ? 5 : 0); if (abs(q) < 9 && y > 0 || abs(q - 250) < 12 && y > 0 || abs(q - 27) < 4 || abs(q - 197) < 4) continue; koy(r() < .68 ? 'agac_a' : r() < .6 ? 'agac_b' : 'servi', yol.m(q, y * (6.9 + r() * .3), .15, r() * 6.3, .74 + r() * .24)); }
    const lam = []; for (let s = -46; s < 330; s += 26) for (const y of [-1, 1]) { const q = s + (y > 0 ? 11 : 0); lam.push([q, y]); koy('lamba', yol.m(q, y * 6.3, .15, y > 0 ? PI : 0)); }
    for (const [s, y] of [[24, 1], [194, 1]]) koy('isik', yol.m(s, y * 6.2, .15, 0));
    for (const s of [-8.5, 16, 62, 150, 236, 268]) koy('bank', yol.m(s, 8.9, .15, PI / 2)); for (const s of [11, 88, 171, 262]) koy('cop', yol.m(s, 7.4, .15, PI / 2));
    koy('kedi', yol.m(-3.6, 7, .15, 2.3)); koy('kedi', yol.m(256.4, 7.4, .15, .8)); koy('bilbord', yol.m(106, 14, .15, .6)); koy('bilbord', yol.m(66, -15, .15, -.5));
    for (const a in yerlesim) { const g = /agac|servi/.test(a); N.push(c.nesne(M[a], yerlesim[a].ms, { doku: g ? dk.agac : dk.sehir, cift: g, durgun: true })); }
    // trafik: [model, serit, kuryenin yaninda oldugu metre, boya]
    const AR = [['taksi', 3.75, 34, [1, .58, .02]], ['otobus', -3.9, 66, [.9, .9, .92]], ['sedan', 4.0, 69, [.05, .09, .2]], ['hatchback', -3.9, 85, [.6, .03, .03]], ['minibus', -3.8, 104, [.95, .3, .03]], ['suv', .15, 110, [.75, .76, .78]], ['dolmus', 3.9, 99, [.95, .62, .05]], ['ticari', .05, 146, [.85, .86, .88]], ['taksi', 3.95, 118, [1, .58, .02]], ['sedan', -3.8, 141, [.3, .31, .33]], ['hatchback', .1, 184, [.05, .22, .5]], ['otobus', -3.9, 178, [.9, .9, .92]], ['taksi', .2, 228, [1, .58, .02]], ['suv', -3.8, 218, [.35, .02, .03]], ['dolmus', -3.8, 262, [.95, .62, .05]], ['ticari', -3.9, -20, [.1, .25, .2]], ['sedan', .1, 288, [.8, .8, .82]]];
    const tur = {}; AR.forEach((a, i) => (tur[a[0]] ||= []).push(i)); const on = {}; for (const a in tur) N.push(on[a] = c.nesne(M[a], tur[a].map(birim), { doku: dk.sehir, rs: tur[a].map(i => [...AR[i][3], 0]), gr: [birim(), birim(), birim(), birim(), birim(), birim()] }));
    const mot = c.nesne(kurye.m.m, [birim()], { doku: dk.kurye, kat: 4, rs: [TURUNCU] }), bin = c.nesne(kurye.m.k, [birim()], { doku: dk.kurye, kat: 4 }); N.push(mot, bin);
    const yaya = [c.nesne(insan.m.kurye, [yol.m(251.7, 8.55, .15, -PI / 2)], { doku: dk.kurye, kat: 4 }), c.nesne(paketYap(c), [carp(yol.m(251.7, 8.55, .15, -PI / 2), tasi(...insan.paket))]), c.nesne(insan.m.musteri, [yol.m(251.72, 9.62, .15, PI / 2)], { doku: dk.musteri, kat: 4 })]; N.push(...yaya);
    // kuryenin serit cizgisi: [metre, u]
    const U = [[0, [4.55]], [14, [3.9]], [34, [.6]], [64, [1.95]], [84, [1.2]], [108, [-1.75]], [127, [-.05]], [148, [1.95]], [166, [.4]], [182, [-1.85]], [206, [1.2]], [228, [3.4]], [252, [4.6]]];
    const uu = s => egri(U, s)[0];
    // kamera: [ileri, saga, yukseklik, bakilan ileri, saga, yukseklik, gorus] kuryeye gore
    const KM = [[0, [3.5, -3.1, 1.25, .1, .55, 1.12, 36]], [.13, [3.0, -3.5, 1.05, .2, .5, 1.1, 36]], [.22, [.6, -4.2, .95, .9, .2, 1.0, 38]], [.31, [-5.2, -1.5, 1.45, 5, .1, 1.15, 46]], [.40, [-3.9, .45, .85, 6, -.2, 1.25, 50]], [.427, [-2.7, -.15, .9, 6, -.1, 1.25, 50]], [.444, [-1.8, 1.9, .9, 3.4, -.2, 1.2, 50]], [.46, [.9, 2.6, .9, 1, -.1, 1.15, 48]], [.49, [4.6, 2.3, .95, -1.5, -.1, 1.15, 46]], [.527, [5.6, .7, 2.5, -2.2, 0, 1.0, 44]], [.57, [6.2, -1.1, 1.3, -3, .1, 1.2, 42]], [.65, [-7.2, -3.2, 4.4, 4.5, .8, 1.5, 46]], [.72, [-8.5, -7.4, 2.6, 2.4, 3.6, 3.4, 48]], [.775, [-5.4, -8.2, 2.0, 2.2, 6, 11.5, 50]], [.84, [-4.6, -2.4, 1.8, -.6, 4.6, 2.2, 44]], [1, [-3.0, 1.2, 1.45, -.45, 4.5, 1.32, 34]]];
    const isik = { yon: [-.42, .62, -.62], renk: [1, .70, .44], siddet: 3.5, ust: [.50, .50, .80], yan: [.52, .42, .48], alt: [.24, .19, .18], dodak: yol.p(125, 0, 6), dgr: 190, sis: .0062, sisbas: 26, sisyuk: 6, islak: .75, poz: .92, pencere: 2.4, dip: .38 };
    const s = { gok: { tepe: [.10, .15, .44], orta: [.52, .30, .52], ufuk: [1.25, .52, .25], hale: [1.5, .62, .2], bulut: [1.15, .50, .38], bulutgolge: [.30, .20, .40], yer: [.20, .15, .16], gunes: [-.30, .13, -.94], ortu: .47, tohum: 4, disk: 1 }, isik, nesneler: N, yol: [1.87, 5.35, .1, .4] };
    return (p, t, oran) => {
      const S = 252 * (q => q * q * (3 - 2 * q) * .55 + q * .45 * yum(0, .12, q) + .45 * (1 - yum(.82, 1, q)) * 0)(kis((p - .15) / .58)), SS = min(S, 252);
      const e = .6, u = uu(SS), du = (uu(SS + e) - uu(SS - e)) / (2 * e), ddu = (uu(SS + 2) - 2 * u + uu(SS - 2)) / 4, kb = (bas(SS + 2) - bas(SS - 2)) / 4, hiz = yum(0, .03, p - .15) * (1 - yum(.69, .73, p));
      const yat = kis((ddu - kb) * 16, -.55, .55) * hiz, B = yol(SS, u), mm = carp(yer(B.x, 0, B.z, B.a - atan2(du, 1)), donZ(-yat)), yt = .012 * sin(t * 9) * hiz;
      c.ornek(mot, [carp(mm, tasi(0, yt * .3, 0))], [TURUNCU]); c.ornek(bin, [carp(mm, tasi(0, yt, 0))]); const indi = p > .775; bin.ac = !indi; yaya.forEach(o => o.ac = indi); mot.gr = bin.gr = motorGrup(kurye.aks, SS / .31, kis(-du * 1.2 - yat * .12 + (1 - hiz) * .22, -.4, .4), kis(.5 * (1 - yum(.1, .2, p)) + .35 * yum(.7, .76, p) * 0 - du * 1.1, -.9, .9));
      const pa = [], lk = [[B.x, 0, B.z, B.a, .22, .78, .55, .3], ...(indi ? [8.55, 9.62].map(u => { const q = yol(251.7, u); return [q.x, .15, q.z, q.a, .05, .05, .6, .22]; }) : [])], ek = (m, q, b, r, g) => pa.push([...nokta(m, q), b, ...r, g]);
      for (const a in tur) {
        const k = K[a], ms = tur[a].map(i => { const [, w, m] = AR[i], q = m + .46 * (S - m) + t * 0, z = yol(q, w), M4 = yer(z.x, 0, z.z, z.a); lk.push([z.x, 0, z.z, z.a, (k[3] - k[0]) * .42, (k[5] - k[2]) * .46, .72, .35]); const x = k[3] * .74, y = a === 'otobus' ? .85 : .72; for (const i of [-1, 1]) { ek(M4, [i * x, y, k[2] - .05], .55, [1, .86, .6], .9); ek(M4, [i * x, y + .15, k[5] + .05], .42, [1, .05, .02], .8); ek(M4, [i * x, .02, k[5] + .5], -.34, [1, .05, .02], .10); } return M4; });
        c.ornek(on[a], ms, tur[a].map(i => [...AR[i][3], 0])); const A = P.aks[a]; if (A?.length) { const q = -(.46 * S) / A[2]; on[a].gr = [birim(), birim(), carp(carp(tasi(0, A[0], A[1]), donX(q)), tasi(0, -A[0], -A[1])), carp(carp(tasi(0, A[3], A[4]), donX(q)), tasi(0, -A[3], -A[4])), birim(), birim()]; }
      }
      ek(mm, [0, .93, -.66], .8, [1, .9, .7], .9); ek(mm, [0, .74, 1.0], .34, [1, .04, .02], .9 + 1.2 * yum(.66, .72, p));
      for (const [q, y] of lam) { const z = yol.p(q, y * 4.35, 7.05); pa.push([...z, 1.7, 1, .72, .36, .85]); pa.push([z[0], .02, z[2], -.9, 1, .66, .3, .05]); }
      const km = egri(KM, p), ce = cerceve(oran, km[6] * PI / 180), sal = [sin(t * .7) * .03, sin(t * .9 + 1) * .02], eS = SS + km[3], o = yol.p(SS + km[0] * ce.u, u + km[1] * ce.u + sal[0], km[2] + sal[1] + ce.dik * .1), h = kadraj(o, yol.p(eS, u + km[4], km[5]), ara3([B.x, 0, B.z], yol.p(251.7, 9.1, 0), yum(.735, .8, p)), ce, oran, 1, 1 - yum(.67, .72, p));
      Object.assign(s, { parilti: pa.filter(q => (q[0] - o[0]) ** 2 + (q[2] - o[2]) ** 2 < 14400), leke: lk, zaman: t, lamba: [3.4, 1.3, 0, 0] }); s.isik.odak = [B.x, .6, B.z]; s.isik.gr = 9;
      return { s, k: { e: o, h, f: ce.f, kx: ce.kx * (p < .8 ? 1 : 1), ky: ce.ky, uz: 700 } };
    };
  },
};

/* ---------- 2. Kapadokya: balonlarin onunde atlayis ---------- */
const gur1 = (() => { const h = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; }; return (x, y) => { const i = floor(x), j = floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return ara(ara(h(i, j), h(i + 1, j), a), ara(h(i, j + 1), h(i + 1, j + 1), a), b); }; })();
const fbm = (x, y, n = 4) => { let s = 0, a = .5; while (n--) { s += a * gur1(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a *= .5; } return s; };
/** yukseklik alani: kare izgara, normal ve renk hesapli */
/** uzun hesap kare kacirmasin: 6 ms'de bir ana is parcacigini birak */
const nefes = () => globalThis.scheduler?.yield ? scheduler.yield() : new Promise(t => setTimeout(t));
const arazi = async (c, x0, z0, x1, z1, nx, nz, yuk, renk, sinif = 17) => {
  const R = [], I = []; let bas = performance.now(); for (let j = 0; j <= nz; j++) { if (performance.now() - bas > 6) { await nefes(); bas = performance.now(); } for (let i = 0; i <= nx; i++) { const x = ara(x0, x1, i / nx), z = ara(z0, z1, j / nz), y = yuk(x, z), e = .7, a = (yuk(x - e, z) - yuk(x + e, z)) / (2 * e), b = (yuk(x, z - e) - yuk(x, z + e)) / (2 * e), l = hypot(a, 1, b); R.push([x, y, z, a / l, 1 / l, b / l, ...renk(x, y, z, 1 / l), sinif]); } }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i, m = k + nx + 1; I.push(k, m, k + 1, k + 1, m, m + 1); } await nefes(); return c.elde(R, I);
};
const kapadokya = {
  paket: { kurye: 'kurye125.bin', P: 'kapadokya.bin' }, doku: { kurye: 'kurye.webp', k: 'kapadokya.webp' },
  async kur(c, { kurye, P, dk }) {
    const N = [], M = P.m, r = zar(21), R0 = [-13, 2.62], R1 = [-64, 1.2]; // rampa ucu ve inis: [z, y]
    const yuk = (x, z) => {
      const ax = abs(x + 6 * sin(z * .018)), yan = yum(9, 62, ax), t = 30 * yan * (.35 + 1.1 * fbm(x * .014 + 5, z * .014)) + 1.5 * fbm(x * .07, z * .07) * yum(3, 12, ax) - .6 * yum(3, 12, ax);
      const kz = z + 38 + 7 * sin(x * .05) + 4 * sin(x * .13), kn = 1 - yum(14, 23, abs(kz)); return t * (1 - .55 * kn) - kn * (19 + 5 * fbm(x * .05, z * .05));
    };
    const krem = [.93, .82, .66], pembe = [.88, .66, .54], koyu = [.74, .56, .42], yesil = [.62, .60, .38];
    N.push(c.nesne(await arazi(c, -210, -330, 210, 96, 210, 150, yuk, (x, y, z, n) => { const b = .5 + .5 * sin(y * 1.15 + fbm(x * .03, z * .03) * 5), k = ara3(ara3(krem, pembe, b), koyu, yum(.9, .62, n) * .5), ax = abs(x + .25 * sin(z * .11)), iz = (1 - yum(2.3, 3.4, ax)) * (1 - .35 * gur1(x * 1.7, z * .6)), tk = 1 - yum(.12, .5, abs(ax - .95)); return ara3(ara3(k, yesil, yum(.93, .99, n) * .28 * fbm(x * .06, z * .06)), ara3([.74, .55, .38], [.60, .42, .28], tk * .7), iz * .9).map(v => v * (.92 + .16 * gur1(x * .5, z * .5))); }), [birim()], { durgun: true }));
    const koy = (a, l, o = {}) => N.push(c.nesne(M[a], l, { doku: dk.k, durgun: true, ...o })), baca = { baca_a: [], baca_b: [], baca_c: [], baca_d: [] }, ad = Object.keys(baca);
    for (let i = 0; i < 210; i++) { const y = r() < .5 ? -1 : 1, z = 40 - r() * 300, x = y * (15 + r() * r() * 110), k = abs(z + 38 + 7 * sin(x * .05) + 4 * sin(x * .13)); if (k < 19) continue; const o = 1 + r() * 1.1; let en = yuk(x, z), ust = en; for (let a = 0; a < 8; a++) { const h = yuk(x + cos(a * .785) * 5 * o, z + sin(a * .785) * 5 * o); en = min(en, h); ust = max(ust, h); } if (ust - en > 11) continue; const gt = (-x * .836 + (z + 78) * .549), gd = abs(x * .549 + (z + 78) * .836); if (gt > 0 && gt < 75 && gd < 13) continue; baca[ad[floor(r() * 3.99)]].push(yer(x, en - .25, z, r() * 6.3, o)); }
    for (const a of ad) koy(a, baca[a]);
    const ev = { ev: [], ev2: [], ev2b: [], ev2c: [], konak: [] }, ea = Object.keys(ev); for (let i = 0; i < 26; i++) { const x = 24 + (i % 7) * 9.5 + r() * 3, z = -92 - floor(i / 7) * 12 - r() * 4; ev[ea[floor(r() * 4.99)]].push(yer(x, yuk(x, z) - .9, z, PI + .5 + r() * .4)); }
    for (const a of ea) koy(a, ev[a]); koy('otel', [yer(-34, yuk(-34, -84) - 1, -84, PI - .8, 1.5), yer(40, yuk(40, 12) - 1, 12, 2.2, 1.3)]);
    koy('rampa', [carp(yer(0, .0, R0[0] + 12.8, 0), [1.15, 0, 0, 0, 0, 1.62, 0, 0, 0, 0, 1.6, 0, 0, 0, 0, 1])]);
    const ot = [], ci = []; for (let i = 0; i < 420; i++) { const x = (r() - .5) * 44, z = 26 - r() * 130; if (abs(x) < 2.8 || yuk(x, z) < -2.5) continue; (r() < .8 ? ot : ci).push(yer(x, yuk(x, z) - .03, z, r() * 6, 1 + r() * 1.1)); } koy('ot', ot, { cift: true, golge: false }); koy('cicek', ci, { cift: true, golge: false });
    // balonlar: [x, y, z, olcek, tur, hiz]
    const BA = [[-27, 15, -78, 1.25, 0], [21, 24, -96, 1.15, 1], [-52, 34, -128, 1.3, 2], [46, 14, -64, 1.1, 2], [8, 44, -150, 1.3, 0], [-16, 52, -205, 1.3, 1], [70, 46, -150, 1.3, 0], [-92, 30, -120, 1.3, 1], [34, 60, -230, 1.3, 2], [-64, 66, -240, 1.3, 0], [105, 36, -170, 1.3, 1], [-120, 58, -210, 1.3, 2], [78, 72, -260, 1.3, 1], [-34, 12, -24, 1.1, 1], [30, 34, -28, 1.1, 0], [-15, 19, 14, 1.15, 2], [24, 27, 34, 1.2, 0], [-44, 33, 46, 1.2, 1], [58, 22, 20, 1.2, 2], [-58, 1, -36, 1.15, 2], [-104, 15, -50, 1.3, 0], [-92, -4, -22, 1.2, 1], [-150, 34, -34, 1.4, 1]], bl = [0, 1, 2].map(i => N[N.push(c.nesne(M['balon_' + 'abc'[i]], BA.filter(b => b[4] === i).map(birim), { doku: dk.k })) - 1]);
    const mot = c.nesne(kurye.m.m, [birim()], { doku: dk.kurye, kat: 4, rs: [TURUNCU] }), bin = c.nesne(kurye.m.k, [birim()], { doku: dk.kurye, kat: 4 }); N.push(mot, bin);
    const isik = { yon: [-.64, .42, .42], renk: [1, .66, .38], siddet: 3.9, ust: [.36, .44, .82], yan: [.52, .44, .48], alt: [.40, .28, .22], dodak: [0, 0, -90], dgr: 170, sis: .0030, sisbas: 55, sisyuk: 15, poz: .86 };
    const s = { gok: { tepe: [.09, .20, .64], orta: [.44, .42, .76], ufuk: [1.45, .72, .42], hale: [1.4, .6, .24], bulut: [1.35, .72, .54], bulutgolge: [.40, .32, .56], yer: [.46, .32, .24], gunes: [.55, .10, -.83], ortu: .52, tohum: 9, disk: 1 }, isik, nesneler: N };
    // hareket: q 0..1 yaklasma, ucus, inis
    const ta = .24, tb = .86, T = 1, dz = R1[0] - R0[0], g = 2 * 12.5, v0 = (R1[1] - R0[1] + .5 * g * T * T) / T; // tepe ~ 9 m
    const KM = [[0, [-.55, 7.5, 1.0, 40, .6]], [.2, [-.35, 5.6, .55, 46, 1.2]], [.34, [.75, 6.2, -1.3, 46, 1.0]], [.52, [1.55, 7.4, .1, 40, .7]], [.68, [2.35, 8.6, -.9, 40, .6]], [.86, [2.6, 7.4, .2, 42, .8]], [1, [2.75, 5.4, -.35, 42, 1.25]]];
    return (p, t, oran) => {
      let z, y, eg = 0, yat = 0, sap = 0; const dr = 12.8;
      if (p < ta) { const q = p / ta; z = ara(46, R0[0], q * (1.35 - .35 * q) / 1); const k = kis((R0[0] + dr - z) / dr); y = z < R0[0] + dr ? 2.62 * (k * k * .62 + k * .38) : 0; eg = z < R0[0] + dr ? .12 + k * .27 : 0; }
      else if (p < tb) { const q = (p - ta) / (tb - ta); z = R0[0] + dz * q; y = R0[1] + v0 * q - .5 * g * q * q; eg = ara(.40, -.16, yum(0, .95, q)); const f = sin(q * PI); yat = -.42 * f * sin(q * PI * 1.1); sap = .34 * f; }
      else { const q = (p - tb) / (1 - tb); z = R1[0] - 26 * q * (1.3 - .3 * q); const y0 = yuk(0, R1[0]); y = ara(R1[1], yuk(0, z), yum(0, .35, q)) - .04 * sin(kis(q * 3) * PI); eg = -.10 * (1 - yum(0, .3, q)); }
      if (p >= tb) y = max(y, yuk(0, z)); if (p < ta && z > R0[0] + dr) y = yuk(0, z);
      const mm = carp(carp(yer(0, y, z, sap), donX(eg)), donZ(yat)), yol = (46 - z); c.ornek(mot, [mm], [TURUNCU]); c.ornek(bin, [carp(mm, tasi(0, p > ta && p < tb ? .05 * sin((p - ta) / (tb - ta) * PI) : 0, 0))]); mot.gr = bin.gr = motorGrup(kurye.aks, yol / .31, p > ta && p < tb ? .32 * sin((p - ta) / (tb - ta) * PI * 1.6) : .03 * sin(t * 3), p > ta ? .35 * sin(kis((p - ta) / (tb - ta)) * PI) : 0);
      BA.forEach((b, i) => { const l = BA.filter(e => e[4] === b[4]), k = l.indexOf(b); bl[b[4]].v.set(yer(b[0] + 2 * sin(t * .06 + i), b[1] + 1.1 * sin(t * .22 + i * 2) + p * 7, b[2], i + t * .03, b[3]), k * 20); bl[b[4]].kirli = true; });
      const pa = [], toz = (z0, y0, a, gu) => { if (gu <= 0) return; for (let i = 0; i < 26; i++) { const k = i * 2.399, d = (1 + i * .16) * a; pa.push([cos(k) * d * .7, y0 + .2 + (i % 5) * .22 * a, z0 + sin(k) * d * .8 + a, 1.1 + a * .5, 1, .74, .5, .028 * gu]); } };
      toz(R0[0] + 1, 2.2, 1 + yum(ta, ta + .2, p) * 2.5, yum(ta - .03, ta + .01, p) * (1 - yum(ta + .1, ta + .26, p))); toz(R1[0], yuk(0, R1[0]), 1 + yum(tb, 1, p) * 3, yum(tb - .005, tb + .02, p) * (1 - yum(tb + .08, 1, p)));
      if (p < ta) for (let i = 0; i < 16; i++) pa.push([.3 * sin(i * 7), y + .15 + i * .03, z + 1.1 + i * .34, .5 + i * .09, 1, .74, .5, .020]);
      for (const b of BA.slice(0, 5)) pa.push([b[0], b[1] + 4.2 * b[3] + p * 7, b[2], 1.2, 1, .55, .15, .25 + .5 * (sin(t * .9 + b[0]) > .6)]);
      const km = egri(KM, p), ce = cerceve(oran, km[3] * PI / 180), R = km[1] * ce.u, h = [0, y + km[4], z - .2], e = [sin(km[0]) * R, max(y + .9 + km[2], yuk(sin(km[0]) * R, z + cos(km[0]) * R) + .55), z + cos(km[0]) * R];
      const ze = yuk(0, z), ye = p > ta && p < tb ? kis(1 - (y - ze) / 9) * .5 : .55; Object.assign(s, { parilti: pa, leke: p > ta && p < tb ? [] : [[0, max(y, ze) + .03, z, sap, .22, .78, ye, .3]], zaman: t, lamba: [2.2, .8, 0, 0] }); isik.odak = [0, y, z]; isik.gr = 7;
      return { s, k: { e, h, f: ce.f, kx: ce.kx * .5, ky: ara(.05, .02, ce.dik), uz: 900 } };
    };
  },
};

/* ---------- 3. Bogaz koprusu: gece, polis arkada ---------- */
const bogaz = {
  paket: { kurye: 'kurye125.bin', polis: 'polis.bin', P: 'bogaz.bin', A: 'sehir.bin' }, doku: { kurye: 'kurye.webp', k: 'bogaz.webp', sehir: 'sehir.webp' },
  async kur(c, { kurye, polis, P, A, dk }) {
    const N = [], M = P.m, r = zar(5), Y = 60, yol = yolYap(() => 0, -420, 420), KU = 210, asf = [.15, .15, .18], cel = [.55, .57, .62];
    // tabliye: yuzey, bordur, yaya yolu, alt govde
    N.push(c.nesne(serit(c, yol, -420, 420, 12, [[-8.4, Y, 8.4, Y, asf, 16], [8.4, Y, 8.4, Y + .18, cel, 0], [8.4, Y + .18, 9.9, Y + .18, cel, 0], [9.9, Y + .18, 9.9, Y - 1.2, cel, 0], [-8.4, Y + .18, -8.4, Y, cel, 0], [-9.9, Y + .18, -8.4, Y + .18, cel, 0], [-9.9, Y - 1.2, -9.9, Y + .18, cel, 0], [9.9, Y - 1.2, 6, Y - 3, cel, 0], [6, Y - 3, -6, Y - 3, cel, 0], [-6, Y - 3, -9.9, Y - 1.2, cel, 0]]), [birim()], { golge: false, durgun: true }));
    const q90 = PI / 2, koy = (a, l, o = {}) => N.push(c.nesne(M[a], l, { doku: dk.k, durgun: true, ...o }));
    koy('kule', [-KU, KU].map(z => yer(0, 142, z, q90)));
    const kr = []; for (let z = -415; z < 420; z += 10) for (const x of [-9.75, 9.75]) kr.push(yer(x, Y + .18, z, q90)); koy('korkuluk', kr, { golge: false });
    const la = []; for (let z = -400; z <= 400; z += 26) for (const x of [-1, 1]) la.push([x, z]); koy('lamba', la.map(([x, z]) => yer(x * 9.2, Y + .1, z, x > 0 ? 0 : PI))); koy('bayrak', [-KU, KU].map(z => yer(8, 143, z, 0, 2)));
    // ana halatlar + askilar
    const hal = z => { const a = abs(z); return a <= KU ? Y + 5.5 + (142 - Y - 5.5) * (a / KU) ** 2 : ara(142, Y + 2, (a - KU) / 210); }, tup = (x, rr, z0, z1, n) => { const R = [], I = []; for (let i = 0; i <= n; i++) { const z = ara(z0, z1, i / n), y = hal(z); for (let j = 0; j < 7; j++) { const a = j / 6 * 2 * PI; R.push([x + cos(a) * rr, y + sin(a) * rr, z, cos(a), sin(a), 0, .6, .62, .66, 0]); if (i < n && j < 6) { const k = i * 7 + j; I.push(k, k + 7, k + 1, k + 1, k + 7, k + 8); } } } return c.elde(R, I); };
    for (const x of [-9.6, 9.6]) N.push(c.nesne(tup(x, .3, -420, 420, 90), [birim()], { durgun: true, cift: true }));
    const kutu = c.elde([[-1, 0], [1, 0], [1, 0], [1, 0]].flatMap((_, i) => { const a = i * q90, n = [cos(a), 0, sin(a)], t = [-sin(a), 0, cos(a)]; return [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([u, v]) => [n[0] * .5 + t[0] * u * .5, v, n[2] * .5 + t[2] * u * .5, ...n, 1, 1, 1, 23]); }), [0, 1, 2, 3].flatMap(i => [0, 2, 1, 0, 3, 2].map(k => k + i * 4)));
    const AS = []; for (let z = -KU + 12; z < KU; z += 9) for (const x of [-9.6, 9.6]) { const y = hal(z); if (y - Y > 1) AS.push([x, z, y - Y]); } for (const q of [-1, 1]) for (let z = KU + 14; z < 400; z += 12) for (const x of [-9.6, 9.6]) { const y = hal(z); if (y - Y > 3) AS.push([x, q * z, y - Y]); }
    const ask = c.nesne(kutu, AS.map(([x, z, h]) => [.13, 0, 0, 0, 0, h, 0, 0, 0, 0, .13, 0, x, Y + .2, z, 1]), { golge: false, cift: true }); N.push(ask);
    // deniz ve kiyilar
    N.push(c.nesne(c.elde([[-900, 0, -900], [900, 0, -900], [900, 0, 900], [-900, 0, 900]].map(a => [...a, 0, 1, 0, .012, .03, .07, 21]), [0, 2, 1, 0, 3, 2]), [birim()], { golge: false, durgun: true }));
    const kiyi = (x, z) => { const q = abs(z) - 232 - 26 * sin(x * .011 + (z > 0 ? 2 : 0)) - 12 * sin(x * .031); return q < 0 ? -3 + q * .1 : 1.5 + min(q * .30, 46) * (.65 + .7 * fbm(x * .008 + 3, z * .008)); };
    for (const y of [-1, 1]) N.push(c.nesne(await arazi(c, -560, y > 0 ? 200 : -620, 560, y > 0 ? 620 : -200, 80, 34, kiyi, (x, y2) => y2 < 1 ? [.2, .2, .24] : [.10, .15, .13]), [birim()], { durgun: true, golge: false }));
    const EV = ['cumba', 'cumba_b', 'cumba_c', 'yali', 'apt', 'apt_b', 'apt_y'], el = {}, isk = [];
    for (let i = 0; i < 900; i++) { const y = r() < .5 ? -1 : 1, x = (r() - .5) * 760, z = y * (236 + r() * r() * 260), h = kiyi(x, z); if (h < 1 || abs(x) < 20) continue; const a = EV[floor((h > 9 ? 4 + r() * 3 : r() * 4.2))]; if (r() < .62) (el[a] ||= []).push(yer(x, h, z, (y > 0 ? 0 : PI) + (r() - .5) * .9, 1.1 + r() * .7)); if (r() < .85) isk.push([x + r() * 6, h + 3 + r() * 9, z, .9 + r() * 1.1, ...(r() < .8 ? [1, .68 + r() * .2, .3 + r() * .2] : [.6, .8, 1]), .5 + r() * .7]); }
    for (const a in el) koy(a, el[a], { golge: false });
    koy('ortakoy', [yer(-46, 1, 238, .2, 1.15)]); koy('kiz', [yer(-210, .5, -60, 1, 1.2)]); koy('galata', [yer(-250, kiyi(-250, 330), 330, 0, 1.2)]); koy('camlica', [yer(190, kiyi(190, -430) - 2, -430, 0, 1.25)]);
    const vap = c.nesne(M.vapur, [birim(), birim()], { doku: dk.k, golge: false }); N.push(vap);
    for (let i = 0; i < 130; i++) { const y = i % 2 ? 1 : -1, x = -380 + i * 5.9; isk.push([x, 3, y * (230 + 26 * sin(x * .011 + (y > 0 ? 2 : 0))), 1.2, 1, .78, .42, .9]); if (i % 3 === 0) isk.push([x, .6, y * (212 + 24 * sin(x * .011 + (y > 0 ? 2 : 0))), -3.4, 1, .66, .3, .16]); }
    for (const z of [-KU, KU]) for (const x of [-7.5, 7.5]) isk.push([x, 145, z, 2.6, 1, .08, .05, 1.3]);
    // trafik: [model, u, baslangic s, hiz carpani, renk]
    const AR = [['taksi', -6.3, 30, .5, [1, .58, .02]], ['sedan', 2.6, 70, .55, [.5, .52, .55]], ['otobus', 6.4, 96, .5, [.9, .9, .92]], ['hatchback', 2.5, 142, .5, [.5, .02, .03]], ['dolmus', 6.2, 186, .5, [.95, .62, .05]], ['suv', -2.6, 60, -.7, [.08, .1, .14]], ['taksi', -6.2, 170, -.7, [1, .58, .02]], ['minibus', -6.2, 260, -.7, [.9, .9, .9]], ['sedan', -2.7, 330, -.7, [.6, .6, .62]], ['ticari', -2.6, 430, -.7, [.85, .85, .88]], ['taksi', 6.3, -40, .9, [1, .58, .02]]]; AR.shift();
    const tur = {}; AR.forEach((a, i) => (tur[a[0]] ||= []).push(i)); const on = {}; for (const a in tur) N.push(on[a] = c.nesne(A.m[a], tur[a].map(birim), { doku: dk.sehir, rs: tur[a].map(i => [...AR[i][4], 0]) }));
    const mot = c.nesne(kurye.m.m, [birim()], { doku: dk.kurye, kat: 4, rs: [[.18, .55, .03, 0]] }), bin = c.nesne(kurye.m.k, [birim()], { doku: dk.kurye, kat: 4 }), pol = c.nesne(polis.m.p || polis.m.m, [birim(), birim()], { doku: dk.kurye, kat: 4, rs: [[.9, .92, .95, 0], [.9, .92, .95, .5]] }); N.push(mot, bin, pol);
    const isik = { yon: [.35, .8, .45], renk: [.50, .60, 1], siddet: .85, ust: [.10, .12, .30], yan: [.16, .12, .22], alt: [.10, .07, .07], dodak: [0, Y, 0], dgr: 120, sis: .0011, sisbas: 60, sisyuk: 30, islak: .9, poz: 1.25, pencere: 3.2, gece: 1 };
    const s = { gok: { tepe: [.010, .016, .075], orta: [.045, .04, .15], ufuk: [.34, .13, .17], hale: [.16, .18, .3], bulut: [.15, .09, .16], bulutgolge: [.035, .035, .10], yer: [.03, .03, .06], gunes: [.3, .55, -.75], ortu: .5, tohum: 12, disk: .7, yildiz: 2.2 }, isik, nesneler: N, yol: [0, 7.9, .1, .4], lamba: [6, 3.4, 0, 1.5] };
    const KM = [[0, [-5.4, -1.0, 1.15, .3, .2, 1.15, 40]], [.22, [-3.6, 1.9, 1.0, 2.6, -.3, 1.1, 44]], [.42, [1.8, 3.4, 1.5, -.4, -1.2, 1.4, 50]], [.505, [6.0, 4.0, 2.5, -6, -.8, 2.2, 52]], [.55, [9.0, 1.9, 3.5, -9, -.5, 2.6, 52]], [.61, [11.5, .2, 2.7, -14, -.2, 4.2, 52]], [.78, [14, 15, 13, -30, -5, 7, 54]], [1, [46, 66, 44, -70, -10, 14, 50]]];
    return (p, t, oran) => {
      const S = -120 + 190 * p + t * 0, u = 2.2 * 0 + ara(4.4, 4.5, p) + 1.5 * sin(S * .05), du = 1.5 * .05 * cos(S * .05), B = yol(S, u), yat = -1.5 * .0025 * sin(S * .05) * 40, mm = carp(yer(B.x, Y, B.z, -atan2(du, 1)), donZ(-yat));
      c.ornek(mot, [mm], [[.18, .55, .03, 0]]); c.ornek(bin, [carp(mm, tasi(0, .01 * sin(t * 11), 0))]); mot.gr = bin.gr = motorGrup(kurye.aks, (S + t * 6) / .31, -du * .6, .45 * (1 - yum(.3, .5, p)));
      const pa = isk.slice(), ek = (m, q, b, re, g) => pa.push([...nokta(m, q), b, ...re, g]), lk = [[B.x, Y, B.z, 0, .22, .78, .6, .3]], yak = .5 + .5 * sin(t * .7);
      const pm = [[-5.2 - .8 * yak + 1.2 * p, 1.5], [-7.0 + .9 * yak + 1.4 * p, -1.7]].map(([a, b], i) => { const q = S + a, v = u + b + .35 * sin(t * .9 + i * 2), z = yol(q, v); lk.push([z.x, Y, z.z, 0, .24, .8, .6, .3]); return carp(yer(z.x, Y, z.z, -.35 * .9 * cos(t * .9 + i * 2) * .12), donZ(.06 * cos(t * .9 + i * 2))); }); c.ornek(pol, pm, [[.9, .92, .95, 0], [.9, .92, .95, .5]]);
      pol.gr = motorGrup(polis.aks, (S + t * 6) / .36); const fl = i => { const f = t * 1.25 + i * .5; return [0, .5].map(o => { const q = (f + o) % 1; return q < .42 && (q * 7.1) % 1 > .5 ? 1 : .12; }); };
      const li = []; pm.forEach((m, i) => { const [k, b] = fl(i); ek(m, [-.16, 1.42, .78], 1.5, [1, .05, .05], k * 1.1); ek(m, [.16, 1.42, .78], 1.5, [.08, .2, 1], b * 1.5); ek(m, [0, 1.0, -.82], 1.5, [1, .95, .85], 1.2); const z = nokta(m, [0, 1.5, .4]); li.push({ p: z, r: [k * 1.0 + .05, .08, b * 1.4 + .05], g: 26, a: .22 }); });
      for (const a in tur) { const k = A.kutu[a], ms = tur[a].map(i => { const [, w, q0, h] = AR[i], q = q0 + (S + 120) * h * (h > 0 ? 1 : 1) - 120 + (h < 0 ? -0 : 0) + (h < 0 ? -t * 9 % 200 : 0), z = yol(q, w), G = yer(z.x, Y, z.z, h < 0 ? PI : 0); lk.push([z.x, Y, z.z, 0, (k[3] - k[0]) * .42, (k[5] - k[2]) * .46, .8, .35]); const x = k[3] * .74, y = a === 'otobus' ? .85 : .72; for (const j of [-1, 1]) { ek(G, [j * x, y, k[2] - .05], 1.1, [1, .9, .72], 1.3); ek(G, [j * x, y + .15, k[5] + .05], .7, [1, .05, .02], 1.0); ek(G, [j * x, .03, k[2] - 1.6], -.9, [1, .85, .6], .18); ek(G, [j * x, .03, k[5] + .8], -.5, [1, .05, .02], .22); } return G; }); c.ornek(on[a], ms, tur[a].map(i => [...AR[i][4], 0])); }
      ek(mm, [0, .93, -.66], 1.3, [1, .93, .78], 1.5); ek(mm, [0, .74, 1.0], .5, [1, .04, .02], 1.2); ek(mm, [0, .02, 1.3], -.45, [1, .04, .02], .3);
      for (const [x, z] of la) { pa.push([x * 6.7, Y + 9.5, z, 2.6, 1, .76, .42, 1.1]); pa.push([x * 6.3, Y + .03, z, -1.6, 1, .68, .34, .07]); }
      li.push({ p: nokta(mm, [0, .95, -.7]), r: [1, .86, .62], g: 7, a: .03, d: yonu(mm, [0, -.12, -1]), kon: .68 }); const yl = la.reduce((e, q) => (abs(q[1] - B.z) < abs(e[1] - B.z) && q[0] > 0 ? q : e), la[1]); li.push({ p: [6.7, Y + 9.4, yl[1]], r: [1, .74, .42], g: 16, a: .03 });
      ask.v.length && AS.forEach(([x, z], i) => { const w = .5 + .5 * sin(z * .022 - t * .8), q = ara3([.62, .10, 1], [1, .07, .32], w), o = i * 20 + 16; ask.v[o] = q[0]; ask.v[o + 1] = q[1]; ask.v[o + 2] = q[2]; ask.v[o + 3] = 1.5; }); ask.kirli = true;
      c.ornek(vap, [yer(70 - t * 1.6 % 300, 1.6, -40, PI, 1.3), yer(-90 + t * 1.2 % 300, 1.6, 90, 0, 1.3)]);
      const km = egri(KM, p), ce = cerceve(oran, km[6] * PI / 180), e = [B.x + km[1] * ce.u, Y + km[2], B.z - km[0] * -1 * ce.u * (km[0] < 0 ? 1 : 1)], yk = 1 - .75 * ce.dik * (1 - yum(.45, .62, p)), bk = [B.x + km[4] * yk, Y + km[5], B.z + km[3] * yk]; if (km[0] < 0) e[2] = B.z + km[0] * ce.u; const h = kadraj(e, bk, [B.x, 0, B.z], ce, oran);
      Object.assign(s, { parilti: pa, leke: lk, zaman: t, isiklar: li }); isik.odak = [B.x, Y + .6, B.z]; isik.gr = 9;
      return { s, k: { e, h, f: ce.f, kx: ce.kx * (1 - yum(.5, .8, p) * .6), ky: ara(.05, .02, ce.dik), uz: 1400, n: .15 } };
    };
  },
};

/* ---------- 4. Cilgin Ehliyet Sinavi: koniler, dev direksiyon, oto yikama, dev ehliyetin icinden atlayis ---------- */
const ehliyet = {
  paket: { kurye: 'kurye125.bin', P: 'ehliyet.bin' }, doku: { kurye: 'kurye.webp' },
  kur(c, { kurye, P, dk }) {
    const N = [], M = P.m, r = zar(33), q90 = PI / 2, koy = (a, l, o = {}) => N[N.push(c.nesne(M[a], l, { durgun: true, ...o })) - 1], asf = [.12, .14, .20], KR = [.68, .02, .012], BE = [.95, .94, .90], MA = [.01, .17, .72], SI = [.012, .015, .02], TU = [1, .20, .007], SA = [1, .57, .007], MO = [.20, .05, .88];
    const ramp = [[124, 0], [128, .15], [133, 1], [139, 3.6], [145, 7.4], [148, 9.6]], RA = ramp.map(([a, b]) => [a, [b]]), rampY = s => egri(RA, s);
    // yol parcalari: [s0, s1, y fonksiyonu, yari en, tas renkleri]
    const yolla = (s0, s1, yy, en, ren, adim = 2) => {
      const R = [], I = [], n = ceil((s1 - s0) / adim), don = (A, B, C, D, nn, renk, m) => { const k = R.length; for (const v of [A, B, C, D]) R.push([...v, ...nn, ...renk, m]); I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
      for (let i = 0; i < n; i++) { const a = s0 + (s1 - s0) * i / n, b = s0 + (s1 - s0) * (i + 1) / n, y0 = yy(a), y1 = yy(b), l = hypot(b - a, y1 - y0), up = [0, (b - a) / l, (y1 - y0) / l], rk = ren[i % 2]; 
        don([-en, y0, -a], [en, y0, -a], [en, y1, -b], [-en, y1, -b], up, asf, 0);
        for (const w of [-1, 1]) { const x0 = w * en, x1 = w * (en + .9), A = [x0, y0 + .02, -a], B = [x1, y0 + .34, -a], C = [x1, y1 + .34, -b], D = [x0, y1 + .02, -b], nn = [-w * .33, .94, 0]; w > 0 ? don(A, B, C, D, nn, rk, 1) : don(B, A, D, C, nn, rk, 1); const e0 = [x1, y0 - 1.3, -a], e1 = [x1, y1 - 1.3, -b]; w > 0 ? don(e0, e1, C, B, [1, 0, 0], ren[(i + 1) % 2].map(v => v * .8), 1) : don(e1, e0, B, C, [-1, 0, 0], ren[(i + 1) % 2].map(v => v * .8), 1); }
        don([en + .9, y0 - 1.3, -a], [-en - .9, y0 - 1.3, -a], [-en - .9, y1 - 1.3, -b], [en + .9, y1 - 1.3, -b], [0, -1, 0], [.04, .045, .06], 0); }
      for (const [q, f] of [[s0, 1], [s1, -1]]) { const y = yy(q), A = [-en - .9, y - 1.3, -q], B = [en + .9, y - 1.3, -q], C = [en + .9, y + .02, -q], D = [-en - .9, y + .02, -q]; f > 0 ? don(A, B, C, D, [0, 0, 1], [.1, .11, .15], 0) : don(B, A, D, C, [0, 0, -1], [.1, .11, .15], 0); }
      N.push(c.nesne(c.elde(R, I), [birim()], { durgun: true }));
    };
    const duz = () => 0; yolla(-26, 37.2, duz, 8, [KR, BE]); yolla(82.8, 124, duz, 7.4, [MA, BE]); yolla(124, 148, s => rampY(s)[0], 5, [MO, SA], 1); yolla(178, 236, () => -2, 13, [TU, SI]);
    // cizgiler
    const cz = []; for (let s = -22; s < 36; s += 5) cz.push([[0, .03, -s], [.11, .01, 1.3], BE]); for (let s = 86; s < 122; s += 5) cz.push([[0, .03, -s], [.11, .01, 1.3], BE]); for (let i = 0; i < 7; i++) for (const w of [-1, 1]) { const s = 126 + i * 3.2, y = rampY(s + .4)[0]; cz.push([[w * .0, y + .10, -s], [1.5 - 0 * i, .05, .32], SA]); } N.push(c.nesne(kutular(c, cz), [birim()], { golge: false, durgun: true }));
    // direkler (sudan)
    const di = [], db = []; for (const [s, x, y] of [[-16, 5, 0], [-16, -5, 0], [10, 5, 0], [10, -5, 0], [32, 5, 0], [32, -5, 0], [88, 5, 0], [88, -5, 0], [106, 5, 0], [106, -5, 0], [121, 4, 0], [121, -4, 0], [138, 3.5, 2.6], [138, -3.5, 2.6], [146, 3.5, 7.2], [146, -3.5, 7.2], [184, 9, -2], [184, -9, -2], [206, 9, -2], [206, -9, -2], [228, 9, -2], [228, -9, -2]]) { db.push(yer(x, y - 1.3, -s, 0, .8)); di.push([.9, 0, 0, 0, 0, (y + 27) / 2, 0, 0, 0, 0, .9, 0, x, (y - 29) / 2, -s, 1]); } koy('direkbas', db); N.push(c.nesne(kutular(c, [[[0, 0, 0], [1, 1, 1], [.62, .66, .74]]]), di, { durgun: true }));
    koy('baslangic', [yer(0, 0, -6, q90)]); koy('koni_taban', [yer(3.1, 0, -15, -q90 + PI), yer(-3.1, 0, -23, q90 + PI), yer(3.1, 0, -31, -q90 + PI)]);
    const kon = koy('koni', [birim(), birim(), birim()], { durgun: false }), dir = koy('direksiyon', [birim()], { durgun: false }); koy('ayak', [yer(0, 0, -60, 0)]); koy('yikama', [yer(0, 0, -104, q90)]);
    const FI = [[97.5, 5.6, 1, 'firca_1'], [97.5, -2.75, -1, 'firca_2'], [110.5, 2.75, 1, 'firca_3'], [110.5, -5.6, -1, 'firca_1']], fi = FI.map(f => koy(f[3], [birim()], { durgun: false }));
    const kt = yer(0, 13.6, -164, q90), kart = koy('kart', [kt], { durgun: false }), delik = koy('delik', [kt], { durgun: false }); koy('direk', [kt]); koy('bitis', [yer(0, -2, -212, q90)]); koy('yastik', [[17, 0, 0, 0, 0, 2.4, 0, 0, 0, 0, 13, 0, 0, -1.95, -193, 1]]);
    // tribunler ve seyirci
    const TR = []; for (const s of [-2, 43, 88, 133, 178]) TR.push([-46, s, q90], [46, s, -q90]); koy('tribun', TR.map(([x, s, a]) => yer(x, -24, -s, a)), { golge: false });
    const ki = [[[0, .42, 0], [.17, .42, .12], [.05, .07, .14]], [[0, 1.12, 0], [.24, .32, .15], [1, 1, 1], 19], [[0, 1.62, 0], [.13, .16, .14], [.72, .43, .28]], [[0, 1.76, 0], [.145, .06, .155], [.05, .03, .02]], [[-.31, 1.55, .04], [.065, .34, .07], [.72, .43, .28]], [[.31, 1.55, .04], [.065, .34, .07], [.72, .43, .28]]], SE = [], RK = [[1, .2, .01], [1, .57, .01], [.02, .2, .8], [.8, .03, .03], [.9, .9, .88], [.05, .5, .2], [.25, .07, .8], [.02, .5, .6]], rk = [];
    for (const [x, s, a] of TR) for (let b = 0; b < 5; b++) for (let i = 0; i < 26; i++) if (r() < .84) { const w = -20.4 + i * 1.63 + r() * .5, z = 8 - 4 * b - 1; SE.push([x + sin(a) * z + cos(a) * w, -24 + 12 + 3.4 * b, -s + cos(a) * z - sin(a) * w, a, r() * 6.3, 1.25 + r() * .25]); rk.push([...RK[floor(r() * 7.99)], 0]); }
    const sey = c.nesne(kutular(c, ki), SE.map(birim), { rs: rk, golge: false }); N.push(sey);
    koy('bulut', [[-90, 30, -150, 1.6], [70, 44, -210, 2], [-60, 58, -260, 2.2], [120, 36, -90, 1.7], [-130, 50, -40, 2], [40, 70, -330, 2.6], [-20, 46, -380, 2.4], [150, 62, -250, 2.4], [-160, 40, -300, 2.4], [100, 30, 40, 1.8], [-80, 44, 70, 2]].map(([x, y, z, o]) => yer(x, y, z, x, o)), { golge: false });
    const BL = []; for (let i = 0; i < 54; i++) { const w = i % 2 ? 1 : -1, g = floor(i / 6); BL.push([w * (9.6 + r() * 1.4) * (g > 6 ? 1.5 : 1), [-8, 4, 36, 86, 92, 118, 180, 200, 222][g] + r() * 3, 3.4 + r() * 2.4 - (g > 5 ? 2 : 0), r() * 6]); } const bal = c.nesne(M.balon, BL.map(birim), { rs: BL.map((_, i) => [...[[1, .2, .01], [1, .57, .01], [.02, .25, .9], [.8, .02, .05], [.25, .07, .8]][i % 5], 0]) }); N.push(bal);
    N.push(c.nesne(c.elde([[-900, -26, -900], [900, -26, -900], [900, -26, 900], [-900, -26, 900]].map(a => [...a, 0, 1, 0, .02, .36, .50, 21]), [0, 2, 1, 0, 3, 2]), [birim()], { golge: false, durgun: true }));
    const KF = []; for (let i = 0; i < 130; i++) KF.push([(r() - .5) * 5.5, (r() - .5) * 5, 2 + r() * 13, r() * 6.3, r() * 6.3, .1 + r() * .2, (r() - .5) * 7, r() * 6]); const kag = c.nesne(kutular(c, [[[0, 0, 0], [1, .7, .03], [1, 1, 1], 19]]), KF.map(birim), { rs: KF.map((_, i) => [...[[1, .9, .78], [1, .9, .78], [1, .20, .007], [.35, .2, .12], [.7, .02, .02], [1, .57, .01], [.02, .25, .9]][i % 7], 0]), golge: false }); N.push(kag);
    const mot = c.nesne(kurye.m.m, [birim()], { doku: dk.kurye, kat: 4, rs: [TURUNCU] }), bin = c.nesne(kurye.m.k, [birim()], { doku: dk.kurye, kat: 4 }); N.push(mot, bin);
    const isik = { yon: [-.48, .70, .46], renk: [1, .90, .74], siddet: 2.7, ust: [.50, .62, .92], yan: [.46, .50, .58], alt: [.22, .36, .44], dodak: [0, 0, -105], dgr: 150, sis: .0016, sisbas: 90, sisyuk: 60, poz: .84 };
    const s = { gok: { tepe: [.03, .20, .74], orta: [.20, .50, .98], ufuk: [.80, .95, 1.1], hale: [.5, .4, .2], bulut: [1.15, 1.15, 1.18], bulutgolge: [.55, .68, .90], yer: [.10, .40, .5], gunes: [-.48, .70, .46], ortu: .56, tohum: 4, disk: 1 }, isik, nesneler: N, lamba: [1.6, .8, 0, 0] };
    const SK = [[0, [0]], [.20, [25]], [.42, [60]], [.60, [96]], [.70, [118]], [.78, [138]], [.82, [148]], [.90, [163.6]], [1, [178.5]]], SP = p => egri(SK, p);
    const X = s => s < 37.7 ? -3.1 * 0 + (s < 4 ? 0 : [[4, 0], [15, -2.6], [23, 2.6], [31, -2.4], [37.7, 4.2]].reduce((e, q, i, L) => i && s >= L[i - 1][0] && s <= q[0] ? ara(L[i - 1][1], q[1], yum(L[i - 1][0], q[0], s)) : e, 0)) : s < 82.3 ? (() => { const u = s - 60; return -u * sin(-.19 * u / 22.3); })() : [[82.3, 4.2], [97.5, 1.42], [110.5, -1.42], [122, 1.4], [400, 1.4]].reduce((e, q, i, L) => i && s >= L[i - 1][0] && s <= q[0] ? ara(L[i - 1][1], q[1], yum(L[i - 1][0], q[0], s)) : e, 0);
    const Y = s => s < 124 ? (s > 37.7 && s < 82.3 ? .12 + .55 * (1 - yum(3, 7, abs(s - 60))) : 0) : s < 148 ? rampY(s)[0] : (u => 9.6 + .4946 * u - .021146 * u * u)(s - 148);
    const KM = [[0, [-6.6, -2.2, 1.5, 12, .4, 4.4, 54]], [.20, [-7.2, 3.4, 4.6, 7, -.6, .8, 52]], [.42, [-17, 13, 21, 5, 0, -1, 50]], [.60, [-7.0, -1.2, 2.3, 9, -.2, 2.0, 60]], [.72, [-7.4, .8, 2.0, 12, .3, 4.0, 58]], [.82, [-9.5, -3.4, .1, 12, -.4, 4.6, 52]], [.90, [-9.2, -1.2, 1.5, 9, -.5, 1.3, 54]], [.95, [-.8, 5.6, .9, 2.4, -2.4, 1.1, 54]], [1, [7.6, 4.4, .9, -9, -3.4, 4.0, 54]]];
    return (p, t, oran) => {
      const S = SP(p)[0], x = X(S), y = Y(S), dx = (X(S + .4) - X(S - .4)) / .8, dy = S > 147.6 ? .4946 - .0423 * (S - 148) : (Y(S + .5) - Y(S - .5)), a = -atan2(dx, 1), yat = S > 148 ? .12 * sin((S - 148) / 36 * PI) : clampYat((X(S + 2.5) - 2 * x + X(S - 2.5)) * -.16);
      const mm = carp(carp(yer(x, y, -S, a), donX(atan2(dy, 1))), donZ(yat)); c.ornek(mot, [mm], [TURUNCU]); c.ornek(bin, [carp(mm, tasi(0, .01 * sin(t * 8), 0))]); mot.gr = bin.gr = motorGrup(kurye.aks, S / .31, -dx * .5 + yat * .4);
      const kn = [[3.1, 15], [-3.1, 23], [3.1, 31]]; c.ornek(kon, kn.map(([u, q], i) => carp(carp(yer(u, 1.9, -q, t * .9 + S * .05 + i), donX(.16 * sin(t * 1.3 + i * 2))), donZ(.16 * cos(t * 1.3 + i * 2))))); c.ornek(dir, [yer(0, 0, -60, q90 + .19 * (S - 60) / 22.3 * -1 * -1)]);
      FI.forEach((f, i) => c.ornek(fi[i], [yer(f[1], 6.2, -f[0], f[2] * (t * 2.2 + S * .2))])); const de = S > 162.6; kart.ac = !de; delik.ac = de; kag.ac = de;
      if (de) { const u = S - 162.6, k = 1 - Math.exp(-u * .16); KF.forEach((f, i) => { const e = f[2] * k * 1.25, m = carp(carp(yer(1.4 + f[0] * (.5 + k * 1.3) + .4 * sin(t + i), 13.4 + f[1] * (.5 + k * 1.1) + 1.5 * k - .008 * u * u - .5 * (sin(t * .7 + f[7]) + 1) * k, -164 - e, f[3] + t * 1.5 + u * .3, f[5] * 1.0), donX(f[4] + t * 1.2 + u * .2)), birim()); kag.v.set(m, i * 20); }); kag.kirli = true; }
      SE.forEach((q, i) => sey.v.set(yer(q[0], q[1] + max(0, sin(t * (3 + (i % 5) * .5) + q[4])) * (.32 + .5 * de), q[2], q[3], q[5]), i * 20)); sey.kirli = true;
      BL.forEach((q, i) => bal.v.set(carp(yer(q[0] + .25 * sin(t * .8 + q[3]), q[2] + .15 * sin(t * 1.1 + q[3]), -q[1], q[3], 1), donZ(.12 * sin(t * .8 + q[3]))), i * 20)); bal.kirli = true;
      const ha = S > 148 || (S > 37.7 && S < 82.3 && abs(S - 60) > 7 && abs(S - 60) < 17), pa = []; const nk = nokta(mm, [0, .93, -.66]); pa.push([...nk, .8, 1, .95, .8, .6]); pa.push([...nokta(mm, [0, .74, 1]), .35, 1, .05, .02, .7]); for (let i = 0; i < 3; i++) pa.push([-3.2 + i * 3.2, 11.9, -5.2, 1.3, ...(i === 2 ? [.2, 1, .35] : [1, .1, .06]), i === 2 ? 1.1 : .25]);
      if (de) { const fl = Math.exp(-(S - 162.6) * .5); pa.push([1.4, 13, -163.4, 9, 1, .95, .85, .9 * fl]); }
      const km = egri(KM, p), ce = cerceve(oran, km[6] * PI / 180); ce.u *= 1 + 1.15 * ce.dik * yum(.69, .78, p) * (1 - yum(.875, .925, p)); const e = [x * .6 + km[1] * min(ce.u, 1.3), y + km[2], -S - km[0] * ce.u], bk = [x + km[4], y + km[5], -S - km[3]]; { const sc = S + km[0] * ce.u, w = yum(80, 86, sc) * (1 - yum(112, 122, sc)); e[0] = ara(e[0], X(sc), w); } if (e[1] < -1 && S > 176) e[1] = -1; if (S < 148) e[1] = max(e[1], Y(S - km[0] * -1 * ce.u) + .8); if (km[0] < 0 && S - km[0] * -ce.u > 124 && S - km[0] * -ce.u < 148) e[1] = max(e[1], rampY(S + km[0] * ce.u)[0] + .9); const h = kadraj(e, bk, [x, y, -S], ce, oran);
      Object.assign(s, { parilti: pa, leke: ha ? [] : [[x, y, -S, a, .22, .78, .5, .3]], zaman: t }); isik.odak = [x, y + .5, -S]; isik.gr = 9;
      return { s, k: { e, h, f: ce.f, kx: ce.kx * .5, ky: ara(.05, .04, ce.dik), uz: 1200, n: .15 } };
    };
  },
};
const clampYat = v => max(-.55, min(.55, v));

/* ---------- garaj: seffaf zeminde donen motor ---------- */
const sr = v => v.map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4);
const BOYA = { kurye125: [.96, .46, .08], cafe400: [.03, .2, .11], chopper900: [.34, .02, .05], e_kurye: [.1, .6, .62], enduro250: [.42, .78, .12], hiper1300: [.34, .37, .42], kargo150: [.1, .17, .4], klasik150: [.55, .8, .72], kurye_x: [.7, .08, .1], macera1200: [.78, .7, .52], maxi400: [.6, .62, .65], naked800: [.3, .36, .2], sehirli250: [.1, .36, .82], skuter125: [.9, .91, .93], spor600: [.98, .76, .08], super1000: [.1, .1, .12] };
export const garaj = (c, yol = '') => {
  const M = {}, yer0 = c.nesne(c.elde([[-2.6, 0, -2.6], [2.6, 0, -2.6], [2.6, 0, 2.6], [-2.6, 0, 2.6]].map((a, i) => [...a, 0, 1, 0, 1, 1, 1, 22, 1, i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0]), [0, 2, 1, 0, 3, 2]), [birim()], { golge: false, saydam: true });
  const s = { saydam: true, gok: { tepe: [.62, .68, .84], orta: [.22, .26, .36], ufuk: [.48, .48, .50], hale: [.7, .6, .5], bulut: [1.9, 1.9, 1.9], bulutgolge: [.5, .5, .56], yer: [.09, .09, .12], gunes: [-.5, .75, .5], ortu: .62, tohum: 7, disk: 1 }, isik: { yon: [-.42, .86, .58], renk: [1, .96, .90], siddet: 3.1, ust: [.50, .55, .70], yan: [.34, .36, .43], alt: [.22, .21, .24], gr: 1.9, odak: [0, .7, 0], dodak: [0, 0, 0], dgr: 4, sis: 0, sisbas: 500, sisyuk: 1, poz: .92 }, nesneler: [yer0], yol: [0, 0, 0, .5], lamba: [.9, .5, 0, 0] };
  return {
    async al(id) { const [b, d] = await Promise.all([dosyaAl(c, 'paket', yol + (id === 'kurye125' ? 'kurye125.bin' : `m-${id}.bin`)), dosyaAl(c, 'doku', yol + 'kurye.webp')]); return M[id] ||= { aks: b.aks, mot: c.nesne(b.m.m, [birim()], { doku: d, kat: 4, rs: [[...sr(BOYA[id]), 0]] }), bin: c.nesne(b.m.k, [birim()], { doku: d, kat: 4 }), rs: [[...sr(BOYA[id]), 0]] }; },
    kare(id, aci, y, t, oran) {
      const m = M[id], mm = yer(0, y, 0, -2.15 + aci, 1); c.ornek(m.mot, [mm], m.rs); c.ornek(m.bin, [mm]); m.mot.gr = m.bin.gr = motorGrup(m.aks, aci * .6, .16 * sin(aci * .8), -.25 * sin(aci * .8)); s.nesneler = [m.mot, m.bin, yer0];
      return { s, k: { e: [0, 1.32, 6.1], h: [0, .87, 0], f: (oran < 1.3 ? 20.6 * 1.33 / oran : 20.6) * PI / 180, kx: 0, ky: 0, uz: 40, n: .5 } };
    },
  };
};

export const SAHNELER = { sehir, kapadokya, bogaz, ehliyet };
/** ayni dosya bir kez iner; hata olursa sonraki istek yeniden dener */
const dosya = new Map();
const dosyaAl = (c, tur, f) => { if (!dosya.has(f)) dosya.set(f, c[tur](f).catch(e => { dosya.delete(f); throw e; })); return dosya.get(f); };
/** sahnenin dosyalarini indirir ve kurar */
export const yukle = async (c, ad, yol = '') => {
  const S = SAHNELER[ad], v = { dk: {} };
  await Promise.all([...Object.entries(S.paket).map(async ([a, f]) => { v[a] = await dosyaAl(c, 'paket', yol + f); }), ...Object.entries(S.doku).map(async ([a, f]) => { v.dk[a] = await dosyaAl(c, 'doku', yol + f); })]);
  return S.kur(c, v);
};

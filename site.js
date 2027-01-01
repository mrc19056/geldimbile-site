// geldimbile.com: indirme sirasi, kaydiricilar, motor secimi, takip cubugu, video
{
  const $ = (s, k = document) => k.querySelector(s);
  const $$ = (s, k = document) => [...k.querySelectorAll(s)];
  const sakin = matchMedia('(prefers-reduced-motion:reduce)');
  const hafiza = {
    al() { try { return localStorage.getItem('gb-motor'); } catch { return null; } },
    yaz(v) { try { localStorage.setItem('gb-motor', v); } catch {} },
  };

  // Klasor adresleri yalniz canli sunucuda acilir; onizlemede ve dosyadan acinca sonuna index.html gerekir
  if (!/(^|\.)geldimbile\.com$/.test(location.hostname)) {
    for (const a of $$('a[href]')) a.setAttribute('href', a.getAttribute('href').replace(/^(?![a-z]+:)([^#?]*\/)(?=$|#)/, '$1index.html'));
  }

  // Ziyaretcinin telefonuna uyan magaza one gecer
  const iz = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(iz) || (/Macintosh/.test(iz) && navigator.maxTouchPoints > 1);
  const os = ios ? 'ios' : /Android/.test(iz) ? 'android' : '';
  for (const m of $$('.magaza')) {
    const uygun = os && $(`[data-os=${os}]`, m);
    if (uygun) m.prepend(uygun);
  }
  if (os) $('#cubuk-indir').href = $(`.magaza [data-os=${os}]`).href;

  // Yana kayan listeler: oklar ve klavye
  const hedefler = new WeakMap();
  const git = (kutu, yon) => {
    const ogeler = $$(':scope > * > li', kutu);
    const orta = kutu.getBoundingClientRect().left + kutu.clientWidth / 2;
    const fark = e => { const r = e.getBoundingClientRect(); return r.left + r.width / 2 - orta; };
    // Kaydirma surerken yeniden basilirsa son hedeften devam eder
    let su = hedefler.get(kutu) ?? ogeler.reduce((en, e, i) => Math.abs(fark(e)) < Math.abs(fark(ogeler[en])) ? i : en, 0);
    su = Math.min(ogeler.length - 1, Math.max(0, su + yon));
    hedefler.set(kutu, su);
    kutu.scrollTo({ left: kutu.scrollLeft + fark(ogeler[su]), behavior: sakin.matches ? 'auto' : 'smooth' });
  };
  for (const o of $$('.oklar[data-kim]')) {
    const kutu = document.getElementById(o.dataset.kim);
    const [geri, ileri] = $$('button', o);
    geri.addEventListener('click', () => git(kutu, -1));
    ileri.addEventListener('click', () => git(kutu, 1));
  }
  for (const k of $$('.kaydir')) {
    let dur = 0;
    k.addEventListener('scroll', () => { clearTimeout(dur); dur = setTimeout(() => hedefler.delete(k), 200); }, { passive: true });
    k.addEventListener('keydown', e => {
      if (e.target !== k || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      git(k, e.key === 'ArrowRight' ? 1 : -1);
    });
  }

  // Garaj
  const garaj = $('#motorlar'), resim = $('#motor-resim'), serit = $('#korna span');
  const secenek = $$('input[name=motor]');
  const sec = (g, kaydet) => {
    const d = g.dataset, ad = g.parentElement.textContent.trim();
    g.checked = true;
    garaj.dataset.zemin = d.zemin;
    $('#motor-ad').textContent = ad;
    $('#motor-huy').textContent = d.huy;
    $('#motor-hiz').textContent = `${d.hiz} km/h`;
    $('#motor-cizgi').style.width = `${d.hiz / 1.4}%`;
    $('#motor-fiyat').textContent = d.fiyat;
    serit.style.backgroundImage = `url(gorsel/serit/${g.value}.webp)`;
    const yeni = `gorsel/motor/${g.value}.webp`;
    if (resim.getAttribute('src') !== yeni) {
      const on = new Image();
      on.onload = () => {
        if (!g.checked) return;
        resim.src = yeni;
        resim.alt = `${ad} ve sürücüsü`;
        resim.classList.remove('gir');
        void resim.offsetWidth;
        resim.classList.add('gir');
      };
      on.src = yeni;
    }
    if (kaydet) hafiza.yaz(g.value);
  };
  const gorunur = g => {
    const s = g.closest('.secici'), l = g.parentElement;
    s.scrollTo({ left: l.offsetLeft - (s.clientWidth - l.offsetWidth) / 2, behavior: sakin.matches ? 'auto' : 'smooth' });
  };
  for (const g of secenek) g.addEventListener('change', () => { sec(g, true); gorunur(g); });
  $$('#motor-ok button').forEach((b, i) => b.addEventListener('click', () => {
    const su = secenek.findIndex(g => g.checked);
    const g = secenek[(su + (i ? 1 : -1) + secenek.length) % secenek.length];
    sec(g, true);
    gorunur(g);
  }));
  const eski = secenek.find(g => g.value === hafiza.al());
  if (eski) { sec(eski); gorunur(eski); } else sec(secenek.find(g => g.checked) || secenek[0]);

  // 3B yolculuk: yazilar burada acilir; sahneler (uc/akis.js) ilk dokunusta iner, acilmazsa resimleri kalir
  if (document.documentElement.classList.contains('uc')) {
    const kapak = $('.kapak'), pencereler = $$('.yolculuk').map(el => [el, $$('[data-an]', el).map(e => [e, ...e.dataset.an.split(' ').map(Number)])]);
    let bekle = 0, basladi = false;
    const goster = () => {
      bekle = 0;
      const vh = innerHeight;
      for (const [el, ogeler] of pencereler) {
        const r = el.getBoundingClientRect();
        if (r.bottom < -vh || r.top > 2 * vh) continue;
        const p = (vh * .32 - r.top) / (r.height - vh * .5);
        for (const [e, a, b] of ogeler) e.classList.toggle('gor', p >= a && (p <= b || b >= 1));
      }
      if (scrollY < kapak.offsetHeight) kapak.style.setProperty('--q', Math.min(1, scrollY / kapak.offsetHeight).toFixed(3));
    };
    const basla = () => { if (!basladi) { basladi = true; import('./uc/akis.js').catch(e => console.warn('3B acilmadi:', e)); } };
    addEventListener('scroll', () => { basla(); bekle ||= requestAnimationFrame(goster); }, { passive: true });
    addEventListener('resize', () => { bekle ||= requestAnimationFrame(goster); });
    for (const o of ['pointerdown', 'touchstart', 'keydown', 'wheel']) addEventListener(o, basla, { once: true, passive: true });
    $('.siparis .kaydir').removeAttribute('tabindex');
    if (scrollY > 40) basla();
    goster();
  }

  // Takip cubugu: sayfa ilerledikce kurye yaklasir, kapida durur
  const takip = $('#takip'), kurye = $('#korna'), metre = $('#metre'), ust = $('#metre-ust'), kapi = $('#indir');
  let onceki = scrollY, sirada = 0;
  const sur = () => {
    sirada = 0;
    const yol = Math.max(1, kapi.getBoundingClientRect().top + scrollY - innerHeight * .45);
    const p = Math.min(1, Math.max(0, scrollY / yol));
    const vardi = p === 1;
    kurye.style.setProperty('--p', p.toFixed(4));
    if (!sakin.matches) kurye.style.setProperty('--k', Math.floor(scrollY / 18) % 8);
    if (Math.abs(scrollY - onceki) > 2) {
      kurye.classList.toggle('geri', scrollY < onceki && !vardi);
      onceki = scrollY;
    }
    takip.classList.toggle('vardi', vardi);
    ust.textContent = vardi ? 'Kapındayım' : 'Kapına';
    metre.textContent = vardi ? 'Geldim bile!' : `${Math.max(1, Math.round((1 - p) * 742))} m`;
  };
  const iste = () => { sirada ||= requestAnimationFrame(sur); };
  takip.hidden = false;
  addEventListener('scroll', iste, { passive: true });
  addEventListener('resize', iste);
  sur();

  // Sayfadaki magaza dugmeleri gorunurken cubuktaki dugme cekilir
  const gorunen = new Set();
  const bakan = new IntersectionObserver(l => {
    for (const e of l) gorunen[e.intersectionRatio > .85 ? 'add' : 'delete'](e.target);
    $('#cubuk-indir').hidden = gorunen.size > 0;
  }, { rootMargin: '0px 0px -64px', threshold: [0, .86, 1] });
  $$('.magaza').forEach(m => bakan.observe(m));

  // Korna
  const korna = [['cift-bip', 'Bip bip!'], ['ordek', 'Vak!'], ['dolmus', 'Daaat!'], ['melodi', 'Dı dı dıt!']];
  let sira = 0, sus = 0;
  kurye.addEventListener('click', () => {
    const [ses, soz] = korna[sira++ % korna.length];
    const a = new Audio(`ses/${ses}.mp3`);
    a.volume = .6;
    a.play().catch(() => {});
    $('em', kurye).textContent = soz;
    kurye.classList.remove('caldi');
    void kurye.offsetWidth;
    kurye.classList.add('caldi');
    clearTimeout(sus);
    sus = setTimeout(() => kurye.classList.remove('caldi'), 900);
  });

  // Video
  const film = $('#film'), video = $('video', film);
  $('#izle').addEventListener('click', () => {
    if (!film.showModal) { location.href = video.src; return; }
    film.showModal();
    video.play().catch(() => {});
  });
  $('#film-kapat').addEventListener('click', () => film.close());
  film.addEventListener('click', e => { if (e.target === film) film.close(); });
  film.addEventListener('close', () => video.pause());
}

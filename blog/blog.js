// geldimbile.com/blog: magaza sirasi, okuma cubugu, korna, icindekiler, motor tablosu
{
  const $ = (s, k = document) => k.querySelector(s);
  const $$ = (s, k = document) => [...k.querySelectorAll(s)];
  const kok = new URL('../', document.currentScript.src).href;
  const sakin = matchMedia('(prefers-reduced-motion:reduce)');

  // Klasor adresleri yalniz canli sunucuda acilir; onizlemede ve dosyadan acinca sonuna index.html gerekir
  if (!/(^|\.)geldimbile\.com$/.test(location.hostname)) {
    for (const a of $$('a[href]')) a.setAttribute('href', a.getAttribute('href').replace(/^(?![a-z]+:)([^#?]*\/)(?=$|#)/, '$1index.html'));
  }

  // Ziyaretcinin telefonuna uyan magaza one gecer
  const iz = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(iz) || (/Macintosh/.test(iz) && navigator.maxTouchPoints > 1);
  const os = ios ? 'ios' : /Android/.test(iz) ? 'android' : '';
  const magaza = $('.magaza'), uygun = os && $(`[data-os=${os}]`, magaza);
  if (uygun) magaza.prepend(uygun);

  // 16 motor tablosunu sirala
  const tablo = $('.tam-tablo');
  if (tablo) {
    const govde = $('tbody', tablo), dugmeler = $$('.sirala button', tablo);
    $('.sirala', tablo).hidden = false;
    for (const d of dugmeler) {
      d.addEventListener('click', () => {
        const ne = d.dataset.s, yon = ne === 'fiyat' ? 1 : -1;
        for (const o of dugmeler) o.setAttribute('aria-pressed', o === d);
        govde.append(...$$('tr', govde).sort((a, b) => yon * (a.dataset[ne] - b.dataset[ne]) || a.dataset.fiyat - b.dataset.fiyat));
      });
    }
  }

  // Okuma cubugu: kurye yaziyla birlikte yol alir, yazi bitince kapidadir
  const takip = $('#takip'), yazi = $('#devam');
  if (takip) {
    const kurye = $('#korna'), metre = $('#metre'), ust = $('#metre-ust'), indir = $('#cubuk-indir');
    const sure = Number(takip.dataset.dakika);
    const baglar = $$('.icerik a'), basliklar = baglar.map(a => document.getElementById(a.hash.slice(1)));
    try {
      // Ana sayfadaki garajda secilen motor burada da surulur
      const motor = localStorage.getItem('gb-motor');
      if (/^[a-z0-9_]+$/.test(motor || '')) $('span', kurye).style.backgroundImage = `url(${kok}gorsel/serit/${motor}.webp)`;
    } catch {}
    if (uygun) indir.href = uygun.href;

    let onceki = scrollY, sirada = 0;
    const sur = () => {
      sirada = 0;
      const son = Math.max(1, yazi.getBoundingClientRect().bottom + scrollY - innerHeight + 90);
      const p = Math.min(1, Math.max(0, scrollY / son)), vardi = p === 1;
      kurye.style.setProperty('--p', p.toFixed(4));
      if (!sakin.matches) kurye.style.setProperty('--k', Math.floor(scrollY / 18) % 8);
      if (Math.abs(scrollY - onceki) > 2) {
        kurye.classList.toggle('geri', scrollY < onceki && !vardi);
        onceki = scrollY;
      }
      takip.classList.toggle('vardi', vardi);
      ust.textContent = vardi ? 'Kapındayım' : 'Kalan yol';
      metre.textContent = vardi ? 'Geldim bile!' : `${Math.max(1, Math.ceil((1 - p) * sure))} dk`;
      // Tabelada simdiki bolum; gecilenlerin oku geriyi gosterir
      const su = basliklar.reduce((en, b, i) => (b.getBoundingClientRect().top < innerHeight * .35 ? i : en), -1);
      baglar.forEach((a, i) => {
        a.classList.toggle('gecti', i < su);
        if (i === su) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    };
    const iste = () => { sirada ||= requestAnimationFrame(sur); };
    takip.hidden = false;
    addEventListener('scroll', iste, { passive: true });
    addEventListener('resize', iste);
    sur();

    // Magaza dugmeleri gorunurken cubuktaki dugme cekilir
    const bakan = new IntersectionObserver(([e]) => { indir.hidden = e.intersectionRatio > .85; }, { rootMargin: '0px 0px -64px', threshold: [0, .86, 1] });
    bakan.observe(magaza);

    const korna = [['cift-bip', 'Bip bip!'], ['ordek', 'Vak!'], ['dolmus', 'Daaat!'], ['melodi', 'Dı dı dıt!']];
    let sira = 0, sus = 0;
    kurye.addEventListener('click', () => {
      const [ses, soz] = korna[sira++ % korna.length];
      const a = new Audio(`${kok}ses/${ses}.mp3`);
      a.volume = .6;
      a.play().catch(() => {});
      $('em', kurye).textContent = soz;
      kurye.classList.remove('caldi');
      void kurye.offsetWidth;
      kurye.classList.add('caldi');
      clearTimeout(sus);
      sus = setTimeout(() => kurye.classList.remove('caldi'), 900);
    });
  }
}

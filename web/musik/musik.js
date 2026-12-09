/* Bona Music: gerak halaman (pembuka, kata berganti, muncul saat digulir), progres baca, cari lagu, usulan lagu lewat WhatsApp. */
(() => {
  const WA = '6282245276374';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nav = document.getElementById('nav');
  const bar = document.getElementById('bmProgress');
  const onScroll = () => {
    nav?.classList.toggle('is-scrolled', scrollY > 8);
    if (bar) {
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
    }
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  rotator();
  search();
  mode();
  sing();
  usul();
  if (!reduce) addEventListener('DOMContentLoaded', motion);

  // Kata di judul hero berganti pelan; lebar kotak ikut kata aktif.
  function rotator() {
    const box = document.getElementById('bmRot');
    if (!box) return;
    const words = (box.dataset.words || '').split(',').map((w) => w.trim()).filter(Boolean);
    if (words.length < 2) return;
    let i = 0;
    const measure = document.createElement('span');
    measure.className = 'bm-rot__word';
    measure.setAttribute('aria-hidden', 'true');
    measure.style.cssText = 'position:absolute;visibility:hidden';
    box.appendChild(measure);
    const widthOf = (w) => { measure.textContent = w; return measure.offsetWidth + 'px'; };
    const fit = () => { box.style.width = widthOf(words[i]); };
    document.fonts?.ready.then(fit); fit();
    addEventListener('resize', fit);
    if (reduce) return;
    const ease = 'cubic-bezier(.22,.8,.2,1)';
    setInterval(() => {
      if (document.hidden) return;
      i = (i + 1) % words.length;
      const out = box.querySelector('.bm-rot__word:not([aria-hidden])');
      const inn = document.createElement('span');
      inn.className = 'bm-rot__word'; inn.textContent = words[i];
      out.classList.add('is-out'); box.insertBefore(inn, measure);
      box.style.transition = `width .7s ${ease}`; box.style.width = widthOf(words[i]);
      out.animate([{ transform: 'translateY(0)', opacity: 1 }, { opacity: 0, offset: .45 }, { transform: 'translateY(-100%)', opacity: 0 }], { duration: 700, easing: ease }).onfinish = () => out.remove();
      inn.animate([{ transform: 'translateY(100%)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 700, easing: ease });
    }, 2600);
  }

  // Lenis untuk scroll halus, satu pembuka GSAP, dan bagian yang muncul saat masuk layar.
  function motion() {
    if (window.Lenis) {
      const lenis = new Lenis({ duration: 1.1, smoothWheel: true });
      if (window.gsap) { gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
      else { const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
      document.addEventListener('click', (e) => {
        const a = e.target.closest('a[href^="#"]'); if (!a) return;
        const id = a.getAttribute('href'); if (id.length < 2) return;
        const el = document.querySelector(id); if (!el) return;
        e.preventDefault(); lenis.scrollTo(el, { offset: -70 });
        history.replaceState(null, '', id);
      });
      if (window.ScrollTrigger) lenis.on('scroll', ScrollTrigger.update);
    }
    if (!window.gsap) return;
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    if (document.querySelector('.bm-line__in')) {
      tl.from('.bm-line__in', { yPercent: 110, duration: 1.2, stagger: .12 })
        .from(['.bm-hero__status', '.bm-hero__lead', '.bm-hero__ctas'].filter((s) => document.querySelector(s)), { y: 16, opacity: 0, duration: .9, stagger: .08 }, '<.3');
      if (document.querySelector('.bm-fan__card')) tl.from('.bm-fan__card', { y: 40, opacity: 0, duration: 1.1, stagger: .1 }, '<.1');
    } else if (document.querySelector('.bm-songhero')) {
      tl.from('.bm-songhero > *', { y: 18, opacity: 0, duration: 1, stagger: .08 });
    }
    if (!window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    const reveal = gsap.utils.toArray('[data-reveal], .bm-cards > li, .bm-part');
    if (!reveal.length) return;
    try {
      gsap.set(reveal, { y: 14, opacity: 0 });
      ScrollTrigger.batch(reveal, {
        start: 'top 90%', once: true,
        onEnter: (b) => gsap.to(b, { y: 0, opacity: 1, duration: .5, ease: 'power1.out', stagger: .06, overwrite: true }),
      });
      addEventListener('load', () => ScrollTrigger.refresh());
      document.fonts?.ready.then(() => ScrollTrigger.refresh());
    } catch {
      gsap.set(reveal, { clearProps: 'opacity,transform' });
    }
  }

  // Saring daftar lagu di /musik/lagu/ tanpa memuat ulang halaman.
  function search() {
    const input = document.getElementById('bmCari');
    if (!input) return;
    const empty = document.getElementById('bmCariKosong');
    const items = [...document.querySelectorAll('[data-cari]')];
    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      let shown = 0;
      for (const li of items) {
        const on = !q || li.dataset.cari.includes(q);
        li.hidden = !on; if (on) { shown++; li.style.opacity = ''; li.style.transform = ''; }
      }
      document.querySelectorAll('[data-grup]').forEach((g) => { g.hidden = !g.querySelector('[data-cari]:not([hidden])'); });
      empty.hidden = shown > 0;
      window.ScrollTrigger?.refresh();
    });
  }

  // Pilihan tampilan arti per bagian diingat untuk halaman lagu berikutnya.
  function mode() {
    const radios = document.querySelectorAll('input[name="bmMode"]');
    if (!radios.length) return;
    let saved = null;
    try { saved = localStorage.getItem('bmMode'); } catch {}
    radios.forEach((r) => {
      if (saved && r.value === saved) r.checked = true;
      r.addEventListener('change', () => { try { localStorage.setItem('bmMode', r.value); } catch {} window.ScrollTrigger?.refresh(); });
    });
  }

  // Format nyanyi: tandai baris yang sedang dinyanyikan, sembunyikan arti, dan huruf besar.
  function sing() {
    const box = document.querySelector('.bm-sing');
    if (!box) return;
    const items = [...box.querySelectorAll('.bm-stanza li')];
    const store = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
    const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
    const mark = (li, focus) => {
      items.forEach((x) => x.removeAttribute('aria-current'));
      li.setAttribute('aria-current', 'true');
      const btn = li.querySelector('.bm-ly');
      if (focus) btn.focus({ preventScroll: true });
      btn.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    };
    items.forEach((li, i) => {
      const btn = li.querySelector('.bm-ly');
      btn.addEventListener('click', () => (li.getAttribute('aria-current') ? li.removeAttribute('aria-current') : mark(li)));
      btn.addEventListener('keydown', (e) => {
        const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
        if (!step) return;
        const next = items[i + step]; if (!next) return;
        e.preventDefault(); mark(next, true);
      });
    });
    const big = document.getElementById('bmBig');
    const setBig = (on) => { box.classList.toggle('is-big', on); big.setAttribute('aria-pressed', String(on)); };
    setBig(read('bmBig') === '1');
    big.addEventListener('click', () => { const on = big.getAttribute('aria-pressed') !== 'true'; setBig(on); store('bmBig', on ? '1' : '0'); window.ScrollTrigger?.refresh(); });
    const saved = read('bmSing');
    box.querySelectorAll('input[name="bmSing"]').forEach((r) => {
      if (saved && r.value === saved) r.checked = true;
      r.addEventListener('change', () => { store('bmSing', r.value); window.ScrollTrigger?.refresh(); });
    });
  }

  function usul() {
    const form = document.getElementById('usulForm');
    if (!form) return;
    const judul = document.getElementById('usulJudul');
    const err = document.getElementById('usulErr');
    const showErr = (on) => { err.hidden = !on; judul.setAttribute('aria-invalid', on ? 'true' : 'false'); };
    judul.addEventListener('input', () => { if (judul.value.trim()) showErr(false); });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const title = String(data.get('judul') || '').trim();
      if (!title) { showErr(true); judul.focus(); return; }
      showErr(false);
      const artist = String(data.get('artis') || '').trim();
      const want = String(data.get('ingin') || 'semuanya');
      const lines = [
        'Horas, saya mau mengusulkan lagu untuk Bona Music.',
        `Judul: ${title}`,
        artist ? `Penyanyi/pencipta: ${artist}` : '',
        `Yang ingin saya ketahui: ${want}.`,
      ].filter(Boolean);
      window.bonaEvent?.('bona_music_usul', { want });
      window.open(`https://wa.me/${WA}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener');
    });
  }
})();

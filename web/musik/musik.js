/* Bona Music: garis bawah nav saat digulir, dan usulan lagu yang disusun jadi pesan WhatsApp. */
(() => {
  const WA = '6282245276374';
  const nav = document.getElementById('nav');
  const onScroll = () => nav && nav.classList.toggle('is-scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const form = document.getElementById('usulForm');
  if (!form) return;
  const judul = document.getElementById('usulJudul');
  const err = document.getElementById('usulErr');
  const showErr = (on) => {
    err.hidden = !on;
    judul.setAttribute('aria-invalid', on ? 'true' : 'false');
  };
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
    const url = `https://wa.me/${WA}?text=${encodeURIComponent(lines.join('\n'))}`;
    window.bonaEvent?.('bona_music_usul', { want });
    window.open(url, '_blank', 'noopener');
  });
})();

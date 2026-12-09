#!/usr/bin/env node
// Membuat halaman lagu Bona Music dari content/musik/lagu/*.json (halaman lagu, daftar, kartu di /musik/, sitemap).
// Jalankan ulang setiap kali isi lagu berubah: node scripts/musik-build.mjs

import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SRC = join(ROOT, 'content/musik/lagu');
const WEB = join(ROOT, 'web');
const SITE = 'https://bonaasina.my.id';
const V = '20261209d';
const WA = '6282245276374';

const KOLEKSI = {
  batak: { judul: 'Lagu Batak', ket: 'Lagu yang dinyanyikan di pesta, gereja, dan perantauan.' },
  populer: { judul: 'Lagu populer', ket: 'Lagu Indonesia dan luar negeri yang sering dicari artinya.' },
};

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tgl = (iso) => new Date(iso + 'T00:00:00Z').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const paras = (arr) => (arr || []).map((p) => `<p>${esc(p)}</p>`).join('\n          ');

const songs = readdirSync(SRC).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(join(SRC, f), 'utf8')));
const order = ['batak', 'populer'];
songs.sort((a, b) => order.indexOf(a.koleksi) - order.indexOf(b.koleksi) || a.judul.localeCompare(b.judul, 'id'));
for (const s of songs) {
  for (const k of ['slug', 'judul', 'koleksi', 'pencipta', 'ringkas', 'makna', 'sumber', 'diperbarui']) {
    if (!s[k] || (Array.isArray(s[k]) && !s[k].length)) throw new Error(`${s.slug || '?'}: kolom ${k} kosong`);
  }
  if (!KOLEKSI[s.koleksi]) throw new Error(`${s.slug}: koleksi ${s.koleksi} tidak dikenal`);
  if (/—/.test(JSON.stringify(s))) throw new Error(`${s.slug}: ada em dash`);
  // Lagu berhak cipta hanya boleh memuat kutipan pembuka satu baris per bagian, bukan lirik.
  if (s.lirik?.length && !(s.bebasHak === true || (s.izin?.dari && s.izin?.tanggal))) throw new Error(`${s.slug}: lirik lengkap hanya untuk lagu bebas hak atau yang punya izin tertulis (isi "izin": {"dari", "tanggal"})`);
  for (const b of s.bagian || []) {
    if (b.asli && !s.bebasHak && (/\n/.test(b.asli) || b.asli.split(/\s+/).length > 8)) throw new Error(`${s.slug}: kutipan "${b.label}" terlalu panjang untuk lagu berhak cipta`);
  }
}

const head = ({ title, desc, path, jsonld }) => `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${SITE}${path}">
  <meta name="theme-color" content="#24160F">
  <meta property="og:type" content="article">
  <meta property="og:locale" content="id_ID">
  <meta property="og:site_name" content="Bonaasina">
  <meta property="og:url" content="${SITE}${path}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:image" content="${SITE}/assets/img/logo-bonaasina.png">
  <meta name="twitter:card" content="summary">${jsonld ? `\n  <script type="application/ld+json">\n${JSON.stringify(jsonld, null, 1)}\n  </script>` : ''}
  <link rel="icon" href="/assets/img/icon-32.png" sizes="32x32">
  <link rel="apple-touch-icon" href="/assets/img/icon-180.png">
  <link rel="preload" href="/fonts/libre-caslon-display-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/css/fonts.css?v=20261024a">
  <link rel="stylesheet" href="/css/site.css?v=20261209a">
  <link rel="stylesheet" href="/musik/musik.css?v=${V}">
  <link rel="manifest" href="/manifest.webmanifest">
  <link rel="stylesheet" href="/css/pwa.css?v=20261029k">
  <script src="/js/pwa.js?v=20261030a" defer></script>
</head>
<body class="bm">
  <a class="skip" href="#isi">Langsung ke isi</a>

  <nav class="worlds worlds--dark" aria-label="Bagian Bonaasina">
    <a href="/">Bonaasina Kos</a>
    <a href="/musik/" aria-current="true">Bona Music</a>
  </nav>

  <header class="nav bm-nav" id="nav">
    <a class="nav__brand bm-brand" href="/musik/" aria-label="Bona Music, ke beranda musik">Bona <em>Music</em></a>
    <nav class="nav__links" aria-label="Menu Bona Music">
      <a href="/musik/lagu/">Semua lagu</a>
      <a href="/musik/#cara">Cara kami menulis</a>
    </nav>
    <a class="btn btn--red btn--sm nav__cta" href="/musik/#usul">Usulkan lagu</a>
  </header>
`;

const foot = `
  <footer class="bm-foot">
    <div class="bm-foot__in">
      <p class="bm-foot__brand">Bona <em>Music</em></p>
      <p class="bm-foot__note">Bagian dari Bonaasina, Sipoholon, Tapanuli Utara.</p>
      <nav class="bm-foot__links" aria-label="Tautan bawah">
        <a href="/">Bonaasina Kos</a>
        <a href="/musik/lagu/">Semua lagu</a>
        <a href="/kebijakan/">Kebijakan &amp; data pribadi</a>
        <a href="https://wa.me/${WA}?text=${encodeURIComponent('Horas, saya mau melaporkan isi di Bona Music.')}" target="_blank" rel="noopener">Laporkan isi atau hak cipta</a>
      </nav>
    </div>
    <p class="bm-foot__small">© 2026 Bonaasina.</p>
  </footer>

  <script src="/js/config.js?v=20261024a"></script>
  <script src="/vendor/gsap.min.js" defer></script>
  <script src="/vendor/ScrollTrigger.min.js" defer></script>
  <script src="/vendor/lenis.min.js" defer></script>
  <script src="/js/nav.js?v=20261024a" defer></script>
  <script src="/musik/musik.js?v=${V}" defer></script>
</body>
</html>
`;

const card = (s) => `<li data-cari="${esc(`${s.judul} ${s.judulArti || ''} ${s.pencipta}`.toLowerCase())}"><a class="bm-card" href="/musik/lagu/${s.slug}/">
            <span class="bm-card__kol" data-k="${s.koleksi}">${esc(KOLEKSI[s.koleksi].judul)}</span>
            <strong class="bm-card__judul">${esc(s.judul)}</strong>
            <span class="bm-card__oleh">${esc(s.pencipta)}</span>
            <span class="bm-card__ringkas">${esc(s.ringkas)}</span>
          </a></li>`;

function songPage(s) {
  const path = `/musik/lagu/${s.slug}/`;
  const q = encodeURIComponent(`${s.judul} ${s.pencipta.split('(')[0]}`.trim());
  const koreksi = `https://wa.me/${WA}?text=${encodeURIComponent(`Horas, saya mau mengusulkan koreksi untuk halaman lagu ${s.judul} di Bona Music.`)}`;
  const jsonld = {
    '@context': 'https://schema.org', '@type': 'Article', headline: `Arti dan kisah lagu ${s.judul}`, inLanguage: 'id',
    dateModified: s.diperbarui, url: SITE + path, publisher: { '@type': 'Organization', name: 'Bonaasina', url: SITE + '/' },
    about: { '@type': 'MusicComposition', name: s.judul, ...(s.pencipta && !/tidak tercatat|diperdebatkan/i.test(s.pencipta) ? { composer: { '@type': 'Person', name: s.pencipta.replace(/\s*\(.*\)$/, '') } } : {}) },
  };
  const others = songs.filter((o) => o.slug !== s.slug && o.koleksi === s.koleksi).slice(0, 3);
  return head({ title: `Arti lagu ${s.judul}: makna, kisah, pencipta | Bona Music`, desc: s.ringkas, path, jsonld }) + `
  <div class="bm-progress" id="bmProgress" aria-hidden="true"></div>
  <main id="isi">
    <section class="bm-songhero" aria-labelledby="songTitle">
      <p class="bm-crumbs"><a href="/musik/">Bona Music</a> / <a href="/musik/lagu/">Semua lagu</a> / ${esc(KOLEKSI[s.koleksi].judul)}</p>
      <h1 id="songTitle" class="bm-songhero__title">${esc(s.judul)}</h1>
      ${s.judulArti ? `<p class="bm-songhero__arti">${esc(s.judulArti)}</p>` : ''}
      <p class="bm-songhero__oleh">${/^diperdebatkan$/i.test(s.pencipta) ? "Pencipta diperdebatkan" : esc(s.pencipta)}${s.tahun && !/tidak tercatat/i.test(s.tahun) ? ` · ${esc(s.tahun)}` : ''}</p>
    </section>

    <div class="bm-song">
      <article class="bm-song__main">
        <section class="bm-sum" aria-labelledby="sumTitle">
          <h2 id="sumTitle" class="bm-label">Makna singkat</h2>
          <p class="bm-sum__text">${esc(s.ringkas)}</p>
        </section>

${s.lirik?.length ? `
        <section class="bm-part bm-sing" id="nyanyi" aria-labelledby="singTitle">
          <div class="bm-arti__head">
            <h2 id="singTitle">Nyanyikan bersama</h2>
            <div class="bm-sing__tools">
              <fieldset class="bm-mode">
                <legend class="sr-only">Tampilan lirik</legend>
                <input type="radio" name="bmSing" id="bmSingDua" value="dua" checked><label for="bmSingDua">Lirik + arti</label>
                <input type="radio" name="bmSing" id="bmSingAsli" value="asli"><label for="bmSingAsli">Lirik saja</label>
              </fieldset>
              <button type="button" class="bm-big" id="bmBig" aria-pressed="false">Huruf besar</button>
            </div>
          </div>
          <p class="bm-note">Ketuk satu baris untuk menandai posisi Anda, lalu pakai panah atas dan bawah untuk pindah. ${s.izin ? `Lirik dimuat dengan izin dari ${esc(s.izin.dari)}.` : 'Lagu ini bebas hak cipta.'} Terjemahan oleh Bona Music.</p>
          <div class="bm-lyrics">
            ${s.lirik.map((bait) => `<div class="bm-stanza">
              <p class="bm-stanza__label">${esc(bait.label)}</p>
              <ol>
                ${bait.baris.map((l) => `<li><button type="button" class="bm-ly"><span class="bm-ly__asli"${LANG[s.bahasa] ? ` lang="${LANG[s.bahasa]}"` : ''}>${esc(l.asli)}</span><span class="bm-ly__arti"><span lang="id">${esc(l.arti)}</span></span></button></li>`).join('\n                ')}
              </ol>
            </div>`).join('\n            ')}
          </div>
        </section>
` : ''}
        <section class="bm-part" aria-labelledby="maknaTitle">
          <h2 id="maknaTitle">Makna &amp; filosofi</h2>
          ${paras(s.makna)}
        </section>
${s.bagian?.length ? `
        <section class="bm-part bm-arti" aria-labelledby="bagianTitle">
          <div class="bm-arti__head">
            <h2 id="bagianTitle">Arti per bagian</h2>
            ${s.bagian.some((b) => b.asli) ? `<fieldset class="bm-mode">
              <legend class="sr-only">Tampilan arti per bagian</legend>
              <input type="radio" name="bmMode" id="bmModeDua" value="dua" checked><label for="bmModeDua">Dengan kutipan</label>
              <input type="radio" name="bmMode" id="bmModeId" value="id"><label for="bmModeId">Penjelasan saja</label>
            </fieldset>` : ''}
          </div>
          <p class="bm-note">${s.bebasHak ? 'Lirik asli dan terjemahan kami.' : 'Kutipan pembuka tiap bagian, lalu artinya dengan kata-kata kami. Lirik lengkap tidak kami muat karena lagu ini masih dilindungi hak cipta.'}</p>
          <ol class="bm-verses">
            ${s.bagian.map((b) => `<li class="bm-verse"><strong class="bm-verse__label">${esc(b.label)}</strong><div class="bm-verse__grid">${b.asli ? `<p class="bm-verse__asli"${LANG[s.bahasa] ? ` lang="${LANG[s.bahasa]}"` : ''}><span>${esc(b.asli)}</span></p>` : ''}<p class="bm-verse__arti">${esc(b.teks)}</p></div></li>`).join('\n            ')}
          </ol>
        </section>
` : ''}${s.kisah?.length ? `
        <section class="bm-part" aria-labelledby="kisahTitle">
          <h2 id="kisahTitle">Kisah di balik lagu</h2>
          ${paras(s.kisah)}
        </section>
` : ''}${s.penciptaProfil?.length ? `
        <section class="bm-part" aria-labelledby="penciptaTitle">
          <h2 id="penciptaTitle">Pencipta</h2>
          ${paras(s.penciptaProfil)}
        </section>
` : ''}${s.fakta?.length ? `
        <section class="bm-part" aria-labelledby="faktaTitle">
          <h2 id="faktaTitle">Fakta lagu</h2>
          <ul class="bm-facts">
            ${s.fakta.map((f) => `<li>${esc(f)}</li>`).join('\n            ')}
          </ul>
        </section>
` : ''}
        <section class="bm-part bm-sources" aria-labelledby="sumberTitle">
          <h2 id="sumberTitle">Sumber</h2>
          <ol>
            ${s.sumber.map((x) => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.judul)}</a></li>`).join('\n            ')}
          </ol>
          <p class="bm-note">Diperbarui ${tgl(s.diperbarui)}. Ditulis ulang oleh Bona Music dari sumber di atas; lirik lengkap tidak kami muat.</p>
        </section>
      </article>

      <aside class="bm-side" aria-label="Data lagu">
        <dl class="bm-data">
          <div><dt>Pencipta</dt><dd>${esc(s.pencipta)}${s.penciptaCatatan ? `<small>${esc(s.penciptaCatatan)}</small>` : ''}</dd></div>
          ${s.tahun ? `<div><dt>Tahun</dt><dd>${esc(s.tahun)}</dd></div>` : ''}
          ${s.bahasa ? `<div><dt>Bahasa</dt><dd>${esc(s.bahasa)}</dd></div>` : ''}
          ${s.asal ? `<div><dt>Asal</dt><dd>${esc(s.asal)}</dd></div>` : ''}
        </dl>
        <div class="bm-listen">
          <p class="bm-label">Dengar &amp; baca lirik resmi</p>
          <a class="btn btn--ink btn--sm" href="https://open.spotify.com/search/${q}" target="_blank" rel="noopener">Cari di Spotify</a>
          <a class="btn btn--ghost btn--sm" href="https://www.youtube.com/results?search_query=${q}" target="_blank" rel="noopener">Cari di YouTube</a>
        </div>
        <a class="bm-fix" href="${koreksi}" target="_blank" rel="noopener">Ada yang keliru? Usulkan koreksi</a>
      </aside>
    </div>
${others.length ? `
    <section class="section bm-more" aria-labelledby="moreTitle">
      <h2 id="moreTitle">${esc(KOLEKSI[s.koleksi].judul)} lainnya</h2>
      <ul class="bm-cards">
          ${others.map(card).join('\n          ')}
      </ul>
    </section>
` : ''}  </main>
` + foot;
}

function listPage() {
  const groups = order.map((k) => ({ k, items: songs.filter((s) => s.koleksi === k) })).filter((g) => g.items.length);
  return head({ title: 'Semua lagu: arti, kisah, dan pencipta | Bona Music', desc: `${songs.length} lagu yang sudah dibahas Bona Music: lagu Batak dan lagu populer, dijelaskan dalam bahasa Indonesia.`, path: '/musik/lagu/' }) + `
  <main id="isi">
    <section class="bm-songhero" aria-labelledby="listTitle">
      <p class="bm-crumbs"><a href="/musik/">Bona Music</a> / Semua lagu</p>
      <h1 id="listTitle" class="bm-songhero__title">Semua lagu</h1>
      <p class="bm-songhero__oleh">${songs.length} lagu sudah dibahas. Daftar ini terus bertambah.</p>
    </section>
    <div class="bm-search" role="search">
      <label for="bmCari">Cari judul, arti judul, atau pencipta</label>
      <input id="bmCari" type="search" autocomplete="off" placeholder="Misalnya: Butet, Gesang, Queen">
      <p class="bm-search__empty" id="bmCariKosong" hidden>Belum ada lagu yang cocok. <a href="/musik/#usul">Usulkan lagu ini</a> supaya kami bahas.</p>
    </div>
${groups.map((g) => `
    <section class="section bm-more" data-grup aria-labelledby="g-${g.k}">
      <div class="section__head">
        <h2 id="g-${g.k}">${esc(KOLEKSI[g.k].judul)}</h2>
        <p>${esc(KOLEKSI[g.k].ket)}</p>
      </div>
      <ul class="bm-cards">
          ${g.items.map(card).join('\n          ')}
      </ul>
    </section>`).join('\n')}
    <div class="section bm-listcta"><a class="btn btn--red" href="/musik/#usul">Usulkan lagu berikutnya</a></div>
  </main>
` + foot;
}

const LANG = { 'Batak Toba': 'bbc', Inggris: 'en', Indonesia: 'id' };
const write = (rel, html) => { const p = join(WEB, rel); mkdirSync(join(p, '..'), { recursive: true }); writeFileSync(p, html); };
for (const s of songs) write(`musik/lagu/${s.slug}/index.html`, songPage(s));
write('musik/lagu/index.html', listPage());

// Kartu lagu terbaru di /musik/ dan daftar di sitemap, di antara penanda.
const between = (file, a, b, inner) => {
  const p = join(WEB, file); const t = readFileSync(p, 'utf8');
  const i = t.indexOf(a), j = t.indexOf(b);
  if (i < 0 || j < 0) throw new Error(`penanda ${a} tidak ada di ${file}`);
  writeFileSync(p, t.slice(0, i + a.length) + inner + t.slice(j));
};
const pick = [...songs.filter((s) => s.koleksi === 'batak').slice(0, 3), ...songs.filter((s) => s.koleksi === 'populer').slice(0, 3)];
between('musik/index.html', '<!-- lagu:mulai -->', '<!-- lagu:selesai -->', `
      <ul class="bm-cards">
          ${pick.map(card).join('\n          ')}
      </ul>
      `);
const bySlug = (x) => songs.find((s) => s.slug === x);
const fan = ['butet', 'o-tano-batak', 'bengawan-solo'].map(bySlug).filter(Boolean);
between('musik/index.html', '<!-- sorot:mulai -->', '<!-- sorot:selesai -->', `
        ${fan.map((s, i) => `<a class="bm-fan__card bm-fan__card--${i + 1}" href="/musik/lagu/${s.slug}/">
          <span class="bm-card__kol" data-k="${s.koleksi}">${esc(KOLEKSI[s.koleksi].judul)}</span>
          <strong>${esc(s.judul)}</strong>
          ${s.judulArti ? `<em>${esc(s.judulArti)}</em>` : ''}
          <span class="bm-fan__oleh">${esc(s.pencipta)}</span>
        </a>`).join('\n        ')}
        `);
const ex = bySlug('butet');
if (ex) between('musik/index.html', '<!-- contoh:mulai -->', '<!-- contoh:selesai -->', `
      <figure class="bm-sheet" data-reveal aria-labelledby="sheetCap">
        <div class="bm-sheet__head">
          <span class="bm-card__kol">${esc(KOLEKSI[ex.koleksi].judul)}</span>
          <p class="bm-sheet__title">${esc(ex.judul)}</p>
          <p class="bm-sheet__meta">${esc(ex.judulArti)}</p>
        </div>
        <p class="bm-sheet__sum"><span class="bm-label">Makna singkat</span>${esc(ex.ringkas)}</p>
        <ol class="bm-sheet__parts">
          <li><strong>Makna &amp; filosofi</strong><span>Perpisahan keluarga dan tugas membela tanah air dalam satu nyanyian penidur.</span></li>
          <li><strong>Arti per bagian</strong><span>${ex.bagian.length} bagian, dijelaskan dengan kata-kata kami.</span></li>
          <li><strong>Kisah di balik lagu</strong><span>Gua Perjuangan di hutan Naga Timbul, menurut cerita yang beredar.</span></li>
          <li><strong>Pencipta</strong><span>Dua versi: Siddik Sitompul, atau lagu rakyat tanpa nama.</span></li>
          <li><strong>Sumber</strong><span>${ex.sumber.length} sumber, dengan tautan.</span></li>
        </ol>
        <figcaption id="sheetCap"><a class="bm-sheet__link" href="/musik/lagu/${ex.slug}/">Baca halaman ${esc(ex.judul)}</a></figcaption>
      </figure>
      `);
between('musik/index.html', '<!-- jumlah:mulai -->', '<!-- jumlah:selesai -->', `${songs.length} lagu sudah dibahas`);
between('sitemap.xml', '<!-- musik:mulai -->', '<!-- musik:selesai -->', `\n  <url><loc>${SITE}/musik/lagu/</loc></url>\n${songs.map((s) => `  <url><loc>${SITE}/musik/lagu/${s.slug}/</loc><lastmod>${s.diperbarui}</lastmod></url>`).join('\n')}\n  `);
console.log(`Bona Music: ${songs.length} halaman lagu dibuat.`);

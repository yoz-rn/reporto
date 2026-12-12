const tablist = document.querySelector('#experience [role="tablist"]');
const tabs = [...tablist.querySelectorAll('[role="tab"]')];

function select(tab) {
  tabs.forEach(t => {
    const on = t === tab;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
  });
}

tablist.hidden = false;   // JavaScript aktif: tampilkan tab
select(tabs[0]);          // bawaan: Professional

tablist.addEventListener('click', e => {
  const tab = e.target.closest('[role="tab"]');
  if (tab) select(tab);
});

tablist.addEventListener('keydown', e => {
  const i = tabs.indexOf(document.activeElement);
  if (i < 0) return;
  let next = null;
  if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
  if (e.key === 'ArrowLeft')  next = tabs[(i - 1 + tabs.length) % tabs.length];
  if (e.key === 'Home') next = tabs[0];
  if (e.key === 'End')  next = tabs[tabs.length - 1];
  if (next) { e.preventDefault(); next.focus(); select(next); }
});

function initCarousel(root) {
  const track = root.querySelector('.carousel-track');
  const slides = [...track.querySelectorAll('.slide')];
  const [btnPrev, btnNext] = root.querySelectorAll('.carousel-btn');
  const count = root.parentElement.querySelector('[data-slot="count"]');
  let index = 0;

  // 1. Baca posisi dan perbarui tampilan
  function update() {
    index = Math.round(track.scrollLeft / track.clientWidth);
    count.textContent = `${index + 1} / ${slides.length}`;
    btnPrev.setAttribute('aria-disabled', String(index === 0));
    btnNext.setAttribute('aria-disabled', String(index === slides.length - 1));
  }

  // 2. Pindah ke slide tertentu
  function goTo(i) {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
              || document.documentElement.dataset.pm === 'on';
    track.scrollTo({ left: i * track.clientWidth, behavior: calm ? 'auto' : 'smooth' });
  }

  // 3. Aktifkan tombol panah
  [btnPrev, btnNext].forEach(btn => {
    btn.hidden = false;
    btn.addEventListener('click', () => {
      if (btn.getAttribute('aria-disabled') === 'true') return;
      goTo(index + Number(btn.dataset.dir));
    });
  });

  // 4. Ikuti scroll (geser jari, trackpad, Tab ke tautan)
  let ticking = false;
  track.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { update(); ticking = false; });
  });

  // 5. Jaga slide tetap pas saat ukuran jendela berubah
  window.addEventListener('resize', () => {
    track.scrollTo({ left: index * track.clientWidth, behavior: 'auto' });
  });

  update();
}

const carouselRoot = document.querySelector('#projects .carousel');
if (carouselRoot) initCarousel(carouselRoot);
/* ==========================================================================
   SHARED UTILITIES
   ========================================================================== */

/**
 * Mengecek apakah animasi harus diminimalkan berdasarkan preferensi sistem
 * atau status Performance Mode (PM).
 * @returns {boolean}
 */
function isReducedMotion() {
  return (
    matchMedia('(prefers-reduced-motion: reduce)').matches ||
    document.documentElement.dataset.pm === 'on'
  );
}

/* ==========================================================================
   SECTION: HERO (ASCII Barber Pole Animation)
   ========================================================================== */

/**
 * Membangun satu frame HTML untuk animasi ASCII barber pole.
 * @param {number} frame - Indeks frame saat ini (0–7).
 * @param {number} [tall=12] - Tinggi batang barber pole dalam baris.
 * @returns {string}
 */
function buildPoleFrame(frame, tall = 12) {
  const edge = (s) => `<span class="pole-edge">${s}</span>`;
  let out = edge('   .-""-.\n  /______\\\n');

  for (let i = 0; i < tall; i++) {
    const idx = (i - frame + 8) % 4; // Posisi pita pada baris ini
    const pos = i - frame + 7;
    const cls = Math.floor(pos / 4) % 2 === 0 ? 'pole-red' : 'pole-blue';
    const stripe = `<span class="${cls}">///</span>`;
    const row = [`${stripe}   `, `   ${stripe}`, `  ${stripe} `, ` ${stripe}  `][idx];

    out += `${edge('  |')}${row}${edge('|')}\n`;
  }

  return out + edge("  \\______/\n   '----'");
}

/**
 * Menginisialisasi animasi ASCII barber pole dengan deteksi visibilitas viewport
 * dan tab browser.
 * @param {HTMLElement} el - Elemen target <pre>.
 * @param {object} [options]
 * @param {number} [options.tall=12] - Jumlah baris batang.
 * @param {number} [options.frameMs=120] - Interval antar frame dalam milidetik.
 * @returns {{ sync: () => void }}
 */
function initBarberPole(el, { tall = 12, frameMs = 120 } = {}) {
  const frames = Array.from({ length: 8 }, (_, f) => buildPoleFrame(f, tall));
  let frame = 0;
  let timer = null;
  let visible = true;

  const draw = () => {
    el.innerHTML = frames[frame];
  };

  // Menjalankan atau menghentikan interval animasi sesuai kondisi layar & PM
  function sync() {
    const shouldRun = visible && !document.hidden && !isReducedMotion();

    if (shouldRun && !timer) {
      timer = setInterval(() => {
        frame = (frame + 1) % 8;
        draw();
      }, frameMs);
    }

    if (!shouldRun && timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  // Pantau visibilitas elemen di viewport serta perpindahan tab browser
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(el);

  document.addEventListener('visibilitychange', sync);

  draw();
  sync();

  return { sync }; // Diekspos agar tombol Performance Mode (PM) dapat memicu pembaruan
}

/* ==========================================================================
   SECTION: PROJECTS (Carousel Navigation & Scroll Sync)
   ========================================================================== */

/**
 * Menginisialisasi carousel proyek beserta sinkronisasi tombol panah, scroll,
 * dan perubahan ukuran jendela.
 * @param {HTMLElement} root - Elemen kontainer .carousel.
 */
function initCarousel(root) {
  const track = root.querySelector('.carousel-track');
  const slides = [...track.querySelectorAll('.slide')];
  const [btnPrev, btnNext] = root.querySelectorAll('.carousel-btn');
  const count = root.parentElement.querySelector('[data-slot="count"]');
  let index = 0;

  // 1. Baca posisi scroll dan perbarui indikator serta status tombol
  function update() {
    index = Math.round(track.scrollLeft / track.clientWidth);
    count.textContent = `${index + 1} / ${slides.length}`;
    btnPrev.setAttribute('aria-disabled', String(index === 0));
    btnNext.setAttribute('aria-disabled', String(index === slides.length - 1));
  }

  // 2. Gulir menuju slide dengan indeks tertentu
  function goTo(targetIndex) {
    track.scrollTo({
      left: targetIndex * track.clientWidth,
      behavior: isReducedMotion() ? 'auto' : 'smooth',
    });
  }

  // 3. Tampilkan dan pasang listener pada tombol navigasi panah
  [btnPrev, btnNext].forEach((btn) => {
    btn.hidden = false;
    btn.addEventListener('click', () => {
      if (btn.getAttribute('aria-disabled') === 'true') return;
      goTo(index + Number(btn.dataset.dir));
    });
  });

  // 4. Ikuti pergeseran manual (sentuhan, trackpad, atau fokus keyboard)
  let ticking = false;
  track.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      update();
      ticking = false;
    });
  });

  // 5. Jaga posisi slide tetap presisi saat ukuran viewport berubah
  window.addEventListener('resize', () => {
    track.scrollTo({
      left: index * track.clientWidth,
      behavior: 'auto',
    });
  });

  update();
}

/* ==========================================================================
   SECTION: EXPERIENCE (Accessible Tabs)
   ========================================================================== */

/**
 * Menginisialisasi kontrol tab dengan dukungan klik dan navigasi keyboard ARIA
 * (ArrowLeft, ArrowRight, Home, End).
 * @param {HTMLElement} tablist - Elemen kontainer [role="tablist"].
 */
function initExperienceTabs(tablist) {
  const tabs = [...tablist.querySelectorAll('[role="tab"]')];

  function select(activeTab) {
    tabs.forEach((tab) => {
      const isSelected = tab === activeTab;
      const panelId = tab.getAttribute('aria-controls');

      tab.setAttribute('aria-selected', isSelected);
      tab.tabIndex = isSelected ? 0 : -1;
      document.getElementById(panelId).hidden = !isSelected;
    });
  }

  // Tampilkan tablist saat JS aktif dan pilih tab pertama sebagai bawaan
  tablist.hidden = false;
  select(tabs[0]);

  tablist.addEventListener('click', (e) => {
    const tab = e.target.closest('[role="tab"]');
    if (tab) select(tab);
  });

  tablist.addEventListener('keydown', (e) => {
    const currentIndex = tabs.indexOf(document.activeElement);
    if (currentIndex < 0) return;

    const keyMap = {
      ArrowRight: tabs[(currentIndex + 1) % tabs.length],
      ArrowLeft: tabs[(currentIndex - 1 + tabs.length) % tabs.length],
      Home: tabs[0],
      End: tabs[tabs.length - 1],
    };

    const nextTab = keyMap[e.key];
    if (!nextTab) return;

    e.preventDefault();
    nextTab.focus();
    select(nextTab);
  });
}

/* ==========================================================================
   INITIALIZATION (Entry Point)
   ========================================================================== */

const pole = document.querySelector('.barber');
if (pole) initBarberPole(pole);

const carouselRoot = document.querySelector('#projects .carousel');
if (carouselRoot) initCarousel(carouselRoot);

const experienceTablist = document.querySelector('#experience [role="tablist"]');
if (experienceTablist) initExperienceTabs(experienceTablist); 
/* ==========================================================================
   SHARED UTILITIES
   ========================================================================== */

const isReducedMotion =
  window.AsciiAnim?.isReducedMotion ??
  (() =>
    matchMedia('(prefers-reduced-motion: reduce)').matches ||
    document.documentElement.dataset.pm === 'on');

// Splash Screen
function initSplash() {
  const root = document.documentElement;
  if (!root.classList.contains('splash-on')) return;

  const splashEl = document.querySelector('.splash');
  if (!splashEl) return;

  const slEl = splashEl.querySelector('[data-slot="sl"]');
  const runningTextEl = splashEl.querySelector('[data-slot="running-text"]');

  const slAnim =
    slEl && window.AsciiAnim
      ? AsciiAnim.initSteamLocomotive(slEl, {
          frameMs: 70,      // ~14.3 FPS
          stepCols: 3,      // melangkah 3 kolom per tick
          lowPriority: true,
        })
      : null;

  const runningTextAnim =
    runningTextEl && window.AsciiAnim
      ? AsciiAnim.initRunningText(runningTextEl, {
          frameMs: 75,      // ~13.3 FPS
          stepCols: 2,      // melangkah 2 kolom per tick
          gap: 12,
        })
      : null;

  const MAX_MS = 3800;
  let done = false;

  function finish() {
    if (done) return;
    done = true;

    root.classList.remove('splash-on');
    try { sessionStorage.setItem('splashSeen', '1'); } catch (e) {}

    splashEl.removeEventListener('click', finish);
    removeEventListener('keydown', finish);

    slAnim?.stop();
    runningTextAnim?.stop();
  }

  splashEl.addEventListener('click', finish);
  addEventListener('keydown', finish);
  setTimeout(finish, MAX_MS);

  slAnim?.start();
  runningTextAnim?.start();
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

  function update() {
    index = Math.round(track.scrollLeft / track.clientWidth);
    count.textContent = `${index + 1} / ${slides.length}`;
    btnPrev.setAttribute('aria-disabled', String(index === 0));
    btnNext.setAttribute('aria-disabled', String(index === slides.length - 1));
  }

  function goTo(targetIndex) {
    track.scrollTo({
      left: targetIndex * track.clientWidth,
      behavior: isReducedMotion() ? 'auto' : 'smooth',
    });
  }

  [btnPrev, btnNext].forEach((btn) => {
    btn.hidden = false;
    btn.addEventListener('click', () => {
      if (btn.getAttribute('aria-disabled') === 'true') return;
      goTo(index + Number(btn.dataset.dir));
    });
  });

  let ticking = false;
  track.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      update();
      ticking = false;
    });
  });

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

initSplash();

const pole = document.querySelector('.barber');
if (pole && window.AsciiAnim) AsciiAnim.initBarberPole(pole);

const carouselRoot = document.querySelector('#projects .carousel');
if (carouselRoot) initCarousel(carouselRoot);

const experienceTablist = document.querySelector('#experience [role="tablist"]');
if (experienceTablist) initExperienceTabs(experienceTablist);
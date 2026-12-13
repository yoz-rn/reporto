/* ==========================================================================
   ASCII ANIMATION MODULE
   Menampung seluruh animasi ASCII (Splash Screen & Hero) dengan manajemen
   siklus hidup, deteksi visibilitas, dan dukungan Reduced Motion / PM.
   ========================================================================== */

window.AsciiAnim = (() => {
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

  /**
   * Mengukur lebar aktual 1 karakter monospace (1ch) pada elemen target.
   * @param {HTMLElement} el
   * @returns {number}
   */
  function measureCharWidth(el) {
    const probe = document.createElement('span');
    probe.textContent = '0'.repeat(10);
    probe.style.position = 'absolute';
    probe.style.visibility = 'hidden';
    probe.style.pointerEvents = 'none';
    el.appendChild(probe);
    const width = probe.getBoundingClientRect().width / 10;
    probe.remove();
    return width || 8.5;
  }

  /* ========================================================================
     1. SPLASH SCREEN: Steam Locomotive (sl)
     ======================================================================== */

  const SL_FRAMES = [
    [
      "      ====        ________                ___________ ",
      "  _D _|  |_______/        \\__I_I_____===__|_________| ",
      "   |(_)---  |   H\\________/ |   |        =|___ ___|   ",
      "   /     |  |   H  |  |     |   |         ||_| |_||   ",
      "  |      |  |   H  |__--------------------| [___] |   ",
      "  | ________|___H__/__|_____/[][]~\\_______|       |   ",
      "  |/ |   |-----------I_____I [][] []  D   |=======|__ ",
      "__/ =| o |=-~~\\  /~~\\  /~~\\  /~~\\ ____Y___________|__ ",
      " |/-=|___|=    ||    ||    ||    |_____/~\\___/        ",
      "  \\_/      \\O=====O=====O=====O_/      \\_/            "
    ],
    [
      "      ====        ________                ___________ ",
      "  _D _|  |_______/        \\__I_I_____===__|_________| ",
      "   |(_)---  |   H\\________/ |   |        =|___ ___|   ",
      "   /     |  |   H  |  |     |   |         ||_| |_||   ",
      "  |      |  |   H  |__--------------------| [___] |   ",
      "  | ________|___H__/__|_____/[][]~\\_______|       |   ",
      "  |/ |   |-----------I_____I [][] []  D   |=======|__ ",
      "__/ =| o |=-~~\\  /~~\\  /~~\\  /~~\\ ____Y___________|__ ",
      " |/-=|___|=O=====O=====O=====O   |_____/~\\___/        ",
      "  \\_/      \\__/  \\__/  \\__/  \\__/      \\_/            "
    ]
  ];

  /**
   * Menginisialisasi animasi ASCII Steam Locomotive (`sl`) pada splash screen.
   * @param {HTMLElement} el - Elemen target <pre data-slot="sl">.
   * @param {object} [options]
   * @param {number} [options.frameMs=70] - Interval antar frame (~14 FPS).
   * @param {number} [options.stepCols=3] - Jumlah kolom pergeseran per frame.
   * @param {boolean} [options.lowPriority=true] - Jalankan saat browser idle.
   * @returns {{ start: () => void, stop: () => void }}
   */
  function initSteamLocomotive(
    el,
    { frameMs = 70, stepCols = 3, lowPriority = true } = {}
  ) {
    const trainWidth = SL_FRAMES[0][0].length;
    const stride = Math.max(1, Math.floor(stepCols));
    let maxCols = 0;
    let pos = 0;
    let tick = 0;
    let timer = null;
    let idleHandle = null;
    let running = false;
    let stopped = false;

    function updateBounds(resetPos = false) {
      const containerWidth = el.clientWidth || el.parentElement?.clientWidth || 640;
      const charWidth = measureCharWidth(el);
      maxCols = Math.max(20, Math.floor(containerWidth / charWidth));
      if (resetPos || pos > maxCols) {
        pos = maxCols;
      }
    }

    function draw() {
      const sprite = SL_FRAMES[tick % SL_FRAMES.length];
      const output = sprite
        .map((line) => {
          if (pos >= 0) {
            return (' '.repeat(pos) + line).slice(0, maxCols);
          }
          const offset = Math.abs(pos);
          return line.slice(offset, offset + maxCols);
        })
        .join('\n');

      el.textContent = output;
    }

    function step() {
      draw();
      pos -= stride;
      tick++;
      if (pos < -trainWidth) {
        pos = maxCols;
      }
    }

    function sync() {
      const shouldRun = running && !stopped && !document.hidden && !isReducedMotion();

      if (shouldRun && !timer) {
        timer = setInterval(step, frameMs);
      } else if (!shouldRun && timer) {
        clearInterval(timer);
        timer = null;
      }
    }

    function onResize() {
      if (stopped) return;
      updateBounds(false);
    }

    function beginLoop() {
      if (stopped || isReducedMotion()) return;
      running = true;
      updateBounds(true);
      step();
      sync();
    }

    function start() {
      if (stopped || running || isReducedMotion()) return;

      document.addEventListener('visibilitychange', sync);
      window.addEventListener('resize', onResize, { passive: true });

      if (lowPriority && typeof requestIdleCallback === 'function') {
        idleHandle = requestIdleCallback(() => {
          idleHandle = null;
          beginLoop();
        }, { timeout: 200 });
      } else if (lowPriority) {
        idleHandle = setTimeout(() => {
          idleHandle = null;
          beginLoop();
        }, 60);
      } else {
        beginLoop();
      }
    }

    function stop() {
      if (stopped) return;
      stopped = true;
      running = false;

      if (idleHandle !== null) {
        if (typeof cancelIdleCallback === 'function') {
          cancelIdleCallback(idleHandle);
        } else {
          clearTimeout(idleHandle);
        }
        idleHandle = null;
      }

      if (timer) {
        clearInterval(timer);
        timer = null;
      }

      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('resize', onResize);
      el.textContent = '';
    }

    return { start, stop };
  }

  /* ========================================================================
     2. SPLASH SCREEN: Running Text (ASCII Marquee)
     ======================================================================== */

  const LOADING_TEXT_LINES = [
    " _    ___  ___  ___  _  _ _  ___             ___  _    ___  ___  ___  ___   _ _  ___  _    ___          ",
    "| |  | . || . || . \\| || \\ |/  _>           | . \\| |  | __>| . |/ __>| __> | | || . || |  | . \\         ",
    "| |_ | | ||   || | || ||   || <_/\\ _  _  _  |  _/| |_ | _> |   |\\__ \\| _>  |   || | || |_ | | | _  _  _ ",
    "|___|`___'|_|_||___/|_||_\\_|`____/<_><_><_> |_|  |___||___>|_|_|<___/|___> |_|_|`___'|___||___/<_><_><_>"
  ];

  /**
   * Menginisialisasi animasi marquee ASCII untuk teks "LOADING... PLEASE HOLD...".
   * @param {HTMLElement} el - Elemen target <pre data-slot="running-text">.
   * @param {object} [options]
   * @param {number} [options.frameMs=75] - Interval antar frame (~13 FPS).
   * @param {number} [options.stepCols=2] - Jumlah kolom pergeseran per frame.
   * @param {number} [options.gap=12] - Jarak spasi antar pengulangan teks.
   * @returns {{ start: () => void, stop: () => void }}
   */
  function initRunningText(
    el,
    { frameMs = 75, stepCols = 2, gap = 12 } = {}
  ) {
    const spriteWidth = LOADING_TEXT_LINES[0].length;
    const stride = Math.max(1, Math.floor(stepCols));
    const spacer = ' '.repeat(gap);
    const unitLines = LOADING_TEXT_LINES.map((line) => line + spacer);
    const unitWidth = unitLines[0].length;

    let maxCols = 0;
    let offset = 0;
    let timer = null;
    let running = false;
    let stopped = false;

    function updateBounds(initOffset = false) {
      const containerWidth = el.clientWidth || el.parentElement?.clientWidth || 640;
      const charWidth = measureCharWidth(el);
      maxCols = Math.max(20, Math.floor(containerWidth / charWidth));

      if (initOffset) {
        const leadPad = maxCols > spriteWidth ? Math.floor((maxCols - spriteWidth) / 2) : 0;
        offset = (unitWidth - leadPad) % unitWidth;
      }
    }

    function draw() {
      const repeats = Math.ceil((maxCols + unitWidth) / unitWidth);
      el.textContent = unitLines
        .map((unit) => unit.repeat(repeats).slice(offset, offset + maxCols))
        .join('\n');
    }

    function step() {
      draw();
      offset = (offset + stride) % unitWidth;
    }

    function sync() {
      const shouldRun = running && !stopped && !document.hidden && !isReducedMotion();

      if (shouldRun && !timer) {
        timer = setInterval(step, frameMs);
      } else if (!shouldRun && timer) {
        clearInterval(timer);
        timer = null;
      }
    }

    function onResize() {
      if (stopped) return;
      updateBounds(false);
    }

    function start() {
      if (stopped || running || isReducedMotion()) return;
      running = true;

      document.addEventListener('visibilitychange', sync);
      window.addEventListener('resize', onResize, { passive: true });

      updateBounds(true);
      step();
      sync();
    }

    function stop() {
      if (stopped) return;
      stopped = true;
      running = false;

      if (timer) {
        clearInterval(timer);
        timer = null;
      }

      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('resize', onResize);
      el.textContent = '';
    }

    return { start, stop };
  }

  /* ========================================================================
     3. HERO: ASCII Barber Pole
     ======================================================================== */

  function buildPoleFrame(frame, tall = 12) {
    const edge = (s) => `<span class="pole-edge">${s}</span>`;
    let out = edge('   .-""-.\n  /______\\\n');

    for (let i = 0; i < tall; i++) {
      const idx = (i - frame + 8) % 4;
      const pos = i - frame + 7;
      const cls = Math.floor(pos / 4) % 2 === 0 ? 'pole-red' : 'pole-blue';
      const stripe = `<span class="${cls}">///</span>`;
      const row = [`${stripe}   `, `   ${stripe}`, `  ${stripe} `, ` ${stripe}  `][idx];

      out += `${edge('  |')}${row}${edge('|')}\n`;
    }

    return out + edge("  \\______/\n   '----'");
  }

  function initBarberPole(el, { tall = 12, frameMs = 120 } = {}) {
    const frames = Array.from({ length: 8 }, (_, f) => buildPoleFrame(f, tall));
    let frame = 0;
    let timer = null;
    let visible = true;

    const draw = () => {
      el.innerHTML = frames[frame];
    };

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

    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(el);

    document.addEventListener('visibilitychange', sync);

    draw();
    sync();

    return { sync };
  }

  return {
    isReducedMotion,
    initSteamLocomotive,
    initRunningText,
    initBarberPole,
  };
})();
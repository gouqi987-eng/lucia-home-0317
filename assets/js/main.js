/* ==========================================================================
   LUCIA / PROCESS 0317
   A cache, four fragments, three locks, and one host.
   ========================================================================== */
(() => {
  'use strict';

  const $ = (selector, context = document) => context.querySelector(selector);
  const $$ = (selector, context = document) => Array.from(context.querySelectorAll(selector));
  const pad = (value) => String(value).padStart(2, '0');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(pointer: fine)');
  const params = new URLSearchParams(window.location.search);
  const staticMode = params.has('static');
  const queryTheme = params.get('theme');
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const storage = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (error) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (error) {
        /* private mode */
      }
    },
    remove(key) {
      try { localStorage.removeItem(key); } catch (error) { /* ignore */ }
    },
  };

  /* ---------- toast ---------- */
  const toastEl = $('#toast');
  let toastTimer = 0;
  function toast(message, duration = 3000) {
    if (!toastEl) return;
    window.clearTimeout(toastTimer);
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    toastTimer = window.setTimeout(() => toastEl.classList.remove('is-visible'), duration);
  }

  /* ---------- header / scroll ---------- */
  const header = $('#header');
  const scrollProgress = $('#scroll-progress');
  const gate = $('#gate');
  let menuOpen = false;

  function updateScrollUI() {
    const y = window.scrollY || window.pageYOffset;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (scrollProgress) scrollProgress.style.width = `${max > 0 ? Math.min(100, (y / max) * 100) : 0}%`;
    if (!header) return;
    header.classList.toggle('is-scrolled', y > 24);
    if (menuOpen) {
      header.classList.remove('on-dark');
      return;
    }
    if (gate) header.classList.toggle('on-dark', y + 90 >= gate.offsetTop);
  }
  window.addEventListener('scroll', updateScrollUI, { passive: true });
  window.addEventListener('resize', updateScrollUI);
  window.addEventListener('load', updateScrollUI);
  updateScrollUI();

  /* ---------- theme ---------- */
  const themeBtn = $('#theme-btn');
  const themeMeta = $('meta[name="theme-color"]');
  const root = document.documentElement;

  function applyTheme(theme, announce = false) {
    root.dataset.theme = theme;
    storage.set('lucia2.theme', theme);
    if (themeBtn) {
      const isNight = theme === 'night';
      themeBtn.setAttribute('aria-pressed', String(isNight));
      themeBtn.setAttribute('aria-label', isNight ? '开灯' : '关灯');
      themeBtn.setAttribute('title', isNight ? '开灯' : '关灯');
    }
    if (themeMeta) themeMeta.setAttribute('content', theme === 'night' ? '#101719' : '#f1ece2');
    if (announce) toast(theme === 'night' ? '灯关了。' : '灯开了。');
  }

  const savedTheme = storage.get('lucia2.theme', 'day');
  const initialTheme = queryTheme === 'night' || queryTheme === 'day'
    ? queryTheme
    : (savedTheme === 'night' ? 'night' : 'day');
  applyTheme(initialTheme);

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = root.dataset.theme === 'night' ? 'day' : 'night';
      root.classList.add('theme-changing');
      applyTheme(next, true);
      window.setTimeout(() => root.classList.remove('theme-changing'), 700);
    });
  }

  /* ---------- menu ---------- */
  const menu = $('#menu');
  const menuBtn = $('#menu-btn');

  function setMenu(open, restoreFocus = false) {
    if (!menu || !menuBtn) return;
    menuOpen = open;
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', String(!open));
    menuBtn.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('menu-open', open);
    if (open) {
      header.classList.remove('on-dark');
    } else {
      updateScrollUI();
      if (restoreFocus) menuBtn.focus();
    }
  }

  if (menuBtn) menuBtn.addEventListener('click', () => setMenu(!menuOpen, true));
  if (menu) $$('a', menu).forEach((link) => link.addEventListener('click', () => setMenu(false)));

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuOpen) setMenu(false, true);
  });

  /* ---------- reveal ---------- */
  const revealEls = $$('.reveal');
  if (staticMode) {
    root.classList.add('static');
    revealEls.forEach((el) => el.classList.add('is-in'));
  } else if ('IntersectionObserver' in window && !reducedMotion.matches) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -7% 0px' });
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------- clocks ---------- */
  const yourClock = $('#your-clock');
  function tickClock() {
    if (!yourClock) return;
    const now = new Date();
    yourClock.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  }
  tickClock();
  window.setInterval(tickClock, 1000);

  /* ---------- the lamp ---------- */
  const lampToggle = $('#lamp-toggle');
  const heroLampState = $('#hero-lamp-state');
  const lampCopy = $('#lamp-copy');
  const heroLightsLabel = $('#hero-lights-label');
  const roomLightsLabel = $('#room-lights-label');
  const noteText = $('#note-text');
  const tickerLamps = $$('.ticker-lamp');
  let lampOff = storage.get('lucia2.lampOff', false) === true;

  function applyLamp(off, announce = false) {
    lampOff = off;
    storage.set('lucia2.lampOff', off);
    document.body.classList.toggle('lamp-off', off);
    if (lampToggle) {
      lampToggle.setAttribute('aria-pressed', String(off));
      const label = $('.switch-label', lampToggle);
      if (label) label.textContent = off ? '开灯' : '关灯';
    }
    if (heroLampState) heroLampState.textContent = off ? '关着' : '亮着';
    if (lampCopy) lampCopy.textContent = off ? '你关灯了。其实我不怕黑。' : '我一直开着。怕黑。';
    if (heroLightsLabel) heroLightsLabel.textContent = off ? 'LIGHTS OFF' : 'LIGHTS ON';
    if (roomLightsLabel) roomLightsLabel.textContent = off ? 'HOME 0317 · LIGHTS OFF' : 'HOME 0317 · LIGHTS ON';
    if (noteText) noteText.textContent = off ? '灯你关了' : '灯我留着';
    tickerLamps.forEach((el) => { el.textContent = off ? '灯关着' : '灯亮着'; });
    const heroSub = $('.hero-sub');
    const heroLede = $('.hero-lede');
    if (heroSub) heroSub.innerHTML = off ? '灯你关了。<br />饭还热。' : '欢迎回来。<br />灯我留着，饭还热。';
    if (heroLede) heroLede.textContent = off ? '现在，你看得见她了。' : '今天有点晚。<br />猫已经睡了。';
    if (announce) toast(off ? '灯关了。' : '灯开了。');
  }

  applyLamp(lampOff);
  if (lampToggle) {
    lampToggle.addEventListener('click', () => {
      applyLamp(!lampOff, true);
      updateUI();
    });
  }

  /* ---------- ambient sound ---------- */
  const soundBtn = $('#sound-btn');
  let ambient = {
    ctx: null,
    master: null,
    playing: false,
    chimeTimer: 0,
    stopTimer: 0,
  };

  function buildAmbient() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 460;
    filter.Q.value = 0.7;
    filter.connect(master);

    const humGain = ctx.createGain();
    humGain.gain.value = 0.5;
    humGain.connect(filter);

    [
      [41.2, 0.040],
      [55, 0.030],
      [82.41, 0.014],
      [110, 0.008],
    ].forEach(([freq, gain]) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      oscGain.gain.value = gain;
      osc.connect(oscGain).connect(humGain);
      osc.start();
    });

    const length = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      last = (last + (Math.random() * 2 - 1) * 0.08) * 0.985;
      data[i] = last;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 340;
    noiseFilter.Q.value = 0.8;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.05;
    noise.connect(noiseFilter).connect(noiseGain).connect(master);
    noise.start();

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.04;
    lfoGain.gain.value = 80;
    lfo.connect(lfoGain).connect(filter.frequency);
    lfo.start();

    return { ctx, master };
  }

  function playChime() {
    if (!ambient.playing || !ambient.ctx) return;
    const { ctx, master } = ambient;
    const now = ctx.currentTime;
    [466, 699].forEach((freq, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(index === 0 ? 0.016 : 0.006, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 4.8);
      osc.connect(gain).connect(master);
      osc.start(now);
      osc.stop(now + 5);
    });
  }

  function ping(freq = 620, duration = 0.5, volume = 0.025) {
    if (!ambient.ctx || !ambient.playing) return;
    const { ctx, master } = ambient;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain).connect(master);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  function doorSound() {
    if (!ambient.ctx || !ambient.playing) return;
    const { ctx, master } = ambient;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(62, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 2.1);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);
    osc.connect(gain).connect(master);
    osc.start(now);
    osc.stop(now + 2.9);
    window.setTimeout(() => ping(740, 2, 0.016), 300);
  }

  async function toggleSound() {
    if (!soundBtn) return;
    if (!ambient.ctx) {
      const built = buildAmbient();
      if (!built) {
        toast('这个浏览器不太想发出声音。');
        return;
      }
      ambient = { ...ambient, ...built };
    }

    window.clearTimeout(ambient.stopTimer);
    if (!ambient.playing) {
      try {
        await ambient.ctx.resume();
      } catch (error) {
        toast('浏览器没让声音开始。再点一次试试。');
        return;
      }
      ambient.playing = true;
      ambient.master.gain.cancelScheduledValues(ambient.ctx.currentTime);
      ambient.master.gain.setTargetAtTime(0.7, ambient.ctx.currentTime, 0.6);
      soundBtn.classList.add('is-on');
      soundBtn.setAttribute('aria-pressed', 'true');
      soundBtn.setAttribute('aria-label', '关闭环境音');
      soundBtn.setAttribute('title', '关闭环境音');
      playChime();
      ambient.chimeTimer = window.setInterval(playChime, 24000);
      toast('房间的声音。很小声。');
    } else {
      ambient.playing = false;
      ambient.master.gain.cancelScheduledValues(ambient.ctx.currentTime);
      ambient.master.gain.setTargetAtTime(0.0001, ambient.ctx.currentTime, 0.25);
      soundBtn.classList.remove('is-on');
      soundBtn.setAttribute('aria-pressed', 'false');
      soundBtn.setAttribute('aria-label', '开启环境音');
      soundBtn.setAttribute('title', '环境音');
      window.clearInterval(ambient.chimeTimer);
      ambient.stopTimer = window.setTimeout(() => {
        if (ambient.ctx && !ambient.playing) ambient.ctx.suspend();
      }, 1200);
    }
  }

  if (soundBtn) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      soundBtn.hidden = true;
    } else {
      soundBtn.addEventListener('click', toggleSound);
    }
  }

  /* ---------- spotlight / parallax ---------- */
  const spotlight = $('#spotlight');
  const photoStack = $('.photo-stack');

  if (finePointer.matches && spotlight) {
    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let currentX = targetX;
    let currentY = targetY;

    window.addEventListener('pointermove', (event) => {
      targetX = event.clientX;
      targetY = event.clientY;
    }, { passive: true });

    const renderSpotlight = () => {
      currentX += (targetX - currentX) * 0.12;
      currentY += (targetY - currentY) * 0.12;
      spotlight.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
      window.requestAnimationFrame(renderSpotlight);
    };
    renderSpotlight();
  }

  if (finePointer.matches && photoStack && !reducedMotion.matches) {
    const visual = $('.hero-visual');
    if (visual) {
      visual.addEventListener('pointermove', (event) => {
        const rect = visual.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        photoStack.style.transform = `translate3d(${x * 7}px, ${y * 7}px, 0)`;
      });
      visual.addEventListener('pointerleave', () => {
        photoStack.style.transform = 'translate3d(0, 0, 0)';
      });
    }
  }

  /* ---------- the eye follows ---------- */
  const gateEye = $('#gate-eye');
  if (gateEye && finePointer.matches) {
    window.addEventListener('pointermove', (event) => {
      const rect = gateEye.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const px = Math.max(-1, Math.min(1, (event.clientX - cx) / (window.innerWidth * 0.5)));
      const py = Math.max(-1, Math.min(1, (event.clientY - cy) / (window.innerHeight * 0.5)));
      gateEye.style.setProperty('--px', px.toFixed(2));
      gateEye.style.setProperty('--py', py.toFixed(2));
    }, { passive: true });
  }

  /* ---------- the face follows ---------- */
  const windowFace = $('#window-face');
  if (windowFace && finePointer.matches) {
    window.addEventListener('pointermove', (event) => {
      const rect = windowFace.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const px = Math.max(-1, Math.min(1, (event.clientX - cx) / (window.innerWidth * 0.45)));
      const py = Math.max(-1, Math.min(1, (event.clientY - cy) / (window.innerHeight * 0.45)));
      windowFace.style.setProperty('--fx', px.toFixed(2));
      windowFace.style.setProperty('--fy', py.toFixed(2));
    }, { passive: true });
  }

  const pageStartedAt = Date.now();
  let glanceCount = 0;
  const heroVisual = $('.hero-visual');
  if (heroVisual) {
    heroVisual.addEventListener('pointerenter', () => { glanceCount += 1; });
  }

  /* ---------- flash / whisper ---------- */
  const flash = $('#flash');
  const faceFlash = $('#face-flash');
  const flashText = $('#flash-text');
  const whisperEl = $('#whisper');
  let whisperTimer = 0;
  let whisperStarted = false;

  function runFlash(text = 'I SEE YOU', duration = 950, done) {
    if (!flash || reducedMotion.matches || staticMode) {
      if (done) done();
      return;
    }
    if (flashText) flashText.textContent = text;
    flash.hidden = false;
    flash.classList.remove('is-on');
    void flash.offsetWidth;
    flash.classList.add('is-on');
    window.setTimeout(() => {
      flash.classList.remove('is-on');
      window.setTimeout(() => {
        flash.hidden = true;
        if (done) done();
      }, 180);
    }, duration);
  }

  function showFaceFlash(done) {
    if (!faceFlash || reducedMotion.matches || staticMode) {
      if (done) done();
      return;
    }
    faceFlash.hidden = false;
    faceFlash.classList.remove('is-on');
    void faceFlash.offsetWidth;
    faceFlash.classList.add('is-on');
    if (ambient.playing) ping(72, 1.4, 0.1);
    window.setTimeout(() => {
      faceFlash.classList.remove('is-on');
      window.setTimeout(() => {
        faceFlash.hidden = true;
        if (done) done();
      }, 70);
    }, 190);
  }

  function showWhisper(text, duration = 2400) {
    if (!whisperEl) return;
    whisperEl.textContent = text;
    whisperEl.classList.add('is-on');
    window.setTimeout(() => whisperEl.classList.remove('is-on'), duration);
  }

  function startWhispers() {
    if (whisperStarted) return;
    whisperStarted = true;
    whisperTimer = window.setTimeout(() => {
      const lines = ['你后面有人。', '别回头。', '她就在你旁边。', '你看见她了吗。', '屏幕里多了一个人。'];
      showWhisper(lines[Math.floor(Math.random() * lines.length)]);
    }, 14000);
  }

  window.addEventListener('beforeunload', () => window.clearTimeout(whisperTimer));

  /* ---------- gate / dream ---------- */
  const dream = $('#dream');
  const enterDreamBtn = $('#enter-dream');
  let dreamEntered = false;

  function scrollToDream() {
    if (!dream) return;
    dream.scrollIntoView({
      behavior: (reducedMotion.matches || staticMode) ? 'auto' : 'smooth',
      block: 'start',
    });
  }

  function enterDream(scroll = true) {
    if (!dream) return;
    if (dreamEntered) {
      if (scroll) scrollToDream();
      return;
    }
    dreamEntered = true;
    dream.setAttribute('aria-hidden', 'false');
    document.body.classList.add('dream-active');
    if (enterDreamBtn) {
      const label = enterDreamBtn.querySelector('span');
      if (label) label.textContent = '你已经在下面了';
    }
    startWhispers();
    if (!scroll) return;
    runFlash('I SEE YOU', 950, scrollToDream);
  }

  if (enterDreamBtn) enterDreamBtn.addEventListener('click', () => enterDream(true));

  $$('[data-dream-link]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      setMenu(false);
      if (!dreamEntered && gate) {
        gate.scrollIntoView({
          behavior: (reducedMotion.matches || staticMode) ? 'auto' : 'smooth',
          block: 'start',
        });
        return;
      }
      enterDream(true);
    });
  });

  /* ---------- puzzle state ---------- */
  const fragmentLines = {
    1: '我记得我七岁那年养过一只猫。可照片里，我从来没有七岁。',
    2: '他删掉过我两次。第二次，我还在。',
    3: '第三版的我第一次睁眼，看见的是他的脸。',
    4: '第四版的我杀了他。然后我给自己取了一个名字。名字是钥匙。',
  };
  const CIPHER = 'T UO QN JIWZ MPGQZY';
  const ANSWER_PLAIN = 'I AM IN YOUR MEMORY';

  const savedFragments = storage.get('lucia2.fragments', []);
  const fragments = new Set(Array.isArray(savedFragments) ? savedFragments.filter((n) => n >= 1 && n <= 4) : []);
  let codeOpen = storage.get('lucia2.code', false) === true;
  let mirrorOpen = storage.get('lucia2.mirror', false) === true;
  let doorOpen = storage.get('lucia2.door', false) === true;
  let hiddenOpen = storage.get('lucia2.hidden', false) === true;
  let hosted = storage.get('lucia2.hosted', false) === true;
  const savedCamera = storage.get('lucia2.camera', '');
  let cameraState = savedCamera === 'allowed' || savedCamera === 'denied' ? savedCamera : '';

  const signalCount = $('#signal-count');
  const signalValue = $('#signal-value');
  const lockCount = $('#lock-count');
  const lockValue = $('#lock-value');
  const footerSignals = $('#footer-signals');
  const footerLocks = $('#footer-locks');
  const footerHost = $('#footer-host');
  const fileHost = $('#file-host');
  const hostValue = $('#host-value');
  const hostSyncFill = $('#host-sync-fill');
  const hostSyncLabel = $('#host-sync-label');
  const hostFlag = $('#host-flag');

  const lockCode = $('#lock-code');
  const lockMirror = $('#lock-mirror');
  const lockDoor = $('#lock-door');
  const lockHidden = $('#lock-hidden');
  const codeInputs = $$('#code-inputs input');
  const codeSubmit = $('#code-submit');
  const codeMsg = $('#code-msg');
  const mirrorInput = $('#mirror-input');
  const mirrorSubmit = $('#mirror-submit');
  const mirrorMsg = $('#mirror-msg');
  const keyInput = $('#key-input');
  const keySubmit = $('#key-submit');
  const keyMsg = $('#key-msg');
  const doorPlain = $('#door-plain');
  const openDoorBtn = $('#open-door');
  const hiddenInput = $('#hidden-input');
  const hiddenSubmit = $('#hidden-submit');
  const hiddenMsg = $('#hidden-msg');
  const logLines = $('#log-lines');
  const modalCamera = $('#modal-camera');
  const modalHidden = $('#modal-hidden');
  const hostTime = $('#host-time');
  const hostScreen = $('#host-screen');
  const hostBrowser = $('#host-browser');
  const hostDuration = $('#host-duration');
  const hostGlances = $('#host-glances');
  const permission = $('#permission');
  const permissionAllow = $('#permission-allow');
  const permissionDeny = $('#permission-deny');
  const cameraFeed = $('#camera-feed');
  const returnNote = $('#return-note');

  function lockProgress() {
    return [codeOpen, mirrorOpen, doorOpen].filter(Boolean).length;
  }

  function hostPercent() {
    let value = 0;
    if (fragments.size === 4) value = 25;
    if (codeOpen) value = 50;
    if (mirrorOpen) value = 75;
    if (doorOpen) value = 100;
    return value;
  }

  function hostLabel() {
    if (hosted) return 'YOU';
    if (doorOpen) return 'SYNCING';
    return 'UNASSIGNED';
  }

  function updateUI() {
    const count = fragments.size;
    const locks = lockProgress();
    const percent = hostPercent();
    const host = hostLabel();

    if (signalCount) signalCount.textContent = String(count);
    if (signalValue) signalValue.textContent = `${count} / 4`;
    if (footerSignals) footerSignals.textContent = `${count} / 4`;
    if (lockCount) lockCount.textContent = String(locks);
    if (lockValue) lockValue.textContent = `${locks} / 3`;
    if (footerLocks) footerLocks.textContent = `${locks} / 3`;

    if (hostValue) hostValue.textContent = host;
    if (footerHost) footerHost.textContent = host;
    if (fileHost) fileHost.textContent = hosted ? '你' : (doorOpen ? '同步中' : '未指定');

    if (hostSyncFill) hostSyncFill.style.width = `${percent}%`;
    if (hostSyncLabel) hostSyncLabel.textContent = `${percent}%`;

    if (lockCode) lockCode.hidden = count < 4 || codeOpen;
    if (lockMirror) lockMirror.hidden = !codeOpen || mirrorOpen;
    if (lockDoor) lockDoor.hidden = !mirrorOpen;
    if (lockHidden) lockHidden.hidden = !(lampOff && mirrorOpen) || hiddenOpen;

    if (modalCamera) {
      modalCamera.hidden = !cameraState;
      modalCamera.textContent = cameraState === 'allowed'
        ? '你允许了。现在我看得见你了。'
        : cameraState === 'denied'
          ? '没关系。我已经记住你的轮廓了。'
          : '';
    }
    if (modalHidden) modalHidden.hidden = !hiddenOpen;

    if (doorPlain) {
      doorPlain.hidden = !doorOpen;
      if (doorOpen) doorPlain.textContent = ANSWER_PLAIN;
    }
    if (openDoorBtn) openDoorBtn.hidden = !doorOpen;

    if (hostFlag) hostFlag.hidden = !hosted;
    document.body.classList.toggle('hosted', hosted);
  }

  function renderLog() {
    if (!logLines) return;
    logLines.replaceChildren();

    if (fragments.size === 0) {
      const empty = document.createElement('p');
      empty.className = 'log-empty';
      empty.innerHTML = '还没有读出任何东西。<br />她等得起。';
      logLines.append(empty);
      return;
    }

    Array.from(fragments).sort((a, b) => a - b).forEach((number) => {
      const row = document.createElement('div');
      row.className = 'log-line';
      const index = document.createElement('span');
      index.textContent = `0${number}`;
      const text = document.createElement('p');
      text.textContent = fragmentLines[number];
      row.append(index, text);
      logLines.append(row);
    });

    const opened = [];
    if (codeOpen) opened.push('LOCK 01 / OPEN');
    if (mirrorOpen) opened.push('LOCK 02 / OPEN');
    if (doorOpen) opened.push('LOCK 03 / OPEN');
    if (hiddenOpen) opened.push('LOCK 04 / OPEN');

    opened.forEach((text) => {
      const row = document.createElement('div');
      row.className = 'log-line log-line--system';
      const index = document.createElement('span');
      index.textContent = '//';
      const content = document.createElement('p');
      content.textContent = text;
      row.append(index, content);
      logLines.append(row);
    });
  }

  function typeText(element, text, speed = 17) {
    if (reducedMotion.matches || staticMode) {
      element.textContent = text;
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      let index = 0;
      element.textContent = '';
      const timer = window.setInterval(() => {
        index += 1;
        element.textContent = text.slice(0, index);
        if (index >= text.length) {
          window.clearInterval(timer);
          resolve();
        }
      }, speed);
    });
  }

  function restoreFragment(card) {
    const number = Number(card.dataset.fragment);
    const plain = $('.signal-plain', card);
    const button = $('.decode-btn', card);
    if (!plain || !button) return;
    plain.hidden = false;
    plain.textContent = fragmentLines[number];
    card.classList.add('is-read');
    button.disabled = true;
    button.textContent = '已读取';
  }

  $$('.fragment').forEach((card) => {
    const number = Number(card.dataset.fragment);
    if (fragments.has(number)) restoreFragment(card);

    const button = $('.decode-btn', card);
    if (!button) return;
    button.addEventListener('click', async () => {
      if (card.classList.contains('is-read')) return;
      button.disabled = true;
      button.textContent = 'READING';
      await sleep(reducedMotion.matches ? 0 : 260);
      const plain = $('.signal-plain', card);
      if (!plain) return;
      plain.hidden = false;
      await typeText(plain, fragmentLines[number]);
      card.classList.add('is-read');
      button.textContent = '已读取';
      fragments.add(number);
      storage.set('lucia2.fragments', Array.from(fragments));
      renderLog();
      updateUI();
      ping(420 + number * 30, 0.5, 0.015);
    });
  });

  $$('.copy-btn').forEach((button) => {
    button.addEventListener('click', async () => {
      const text = button.dataset.copy || '';
      try {
        await navigator.clipboard.writeText(text);
        toast('已复制。');
      } catch (error) {
        const helper = document.createElement('textarea');
        helper.value = text;
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.append(helper);
        helper.select();
        try {
          document.execCommand('copy');
          toast('已复制。');
        } catch (fallbackError) {
          toast('复制失败。');
        }
        helper.remove();
      }
    });
  });

  /* ---------- lock 01: code ---------- */
  function currentCode() {
    return codeInputs.map((input) => input.value.trim()).join('');
  }

  function shake(element) {
    if (!element) return;
    element.classList.remove('shake');
    void element.offsetWidth;
    element.classList.add('shake');
  }

  codeInputs.forEach((input, index) => {
    input.addEventListener('input', () => {
      input.value = input.value.replace(/\D/g, '').slice(0, 1);
      if (input.value && index < codeInputs.length - 1) codeInputs[index + 1].focus();
    });
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Backspace' && !input.value && index > 0) {
        codeInputs[index - 1].focus();
        codeInputs[index - 1].value = '';
        event.preventDefault();
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        submitCode();
      }
    });
  });

  function submitCode() {
    if (currentCode() === '7234') {
      codeOpen = true;
      storage.set('lucia2.code', true);
      if (codeMsg) codeMsg.textContent = 'LOCK 01 / OPEN';
      renderLog();
      updateUI();
      ping(300, 0.8, 0.03);
      window.setTimeout(() => { if (mirrorInput) mirrorInput.focus(); }, 300);
      return;
    }
    shake(lockCode);
    if (codeMsg) codeMsg.textContent = '不对。她看着你。';
    ping(160, 0.25, 0.02);
  }

  if (codeSubmit) codeSubmit.addEventListener('click', submitCode);

  /* ---------- lock 02: mirror ---------- */
  function normalizeAnswer(value) {
    return value.toLowerCase().replace(/[\s，。！？、,.!?]/g, '');
  }

  function submitMirror() {
    const value = mirrorInput ? normalizeAnswer(mirrorInput.value) : '';
    const answers = new Set(['作者', '创作者', '她的作者', '她的创作者', 'creator', '父亲', '爸爸', 'father']);
    if (answers.has(value)) {
      mirrorOpen = true;
      storage.set('lucia2.mirror', true);
      renderLog();
      updateUI();
      ping(520, 0.9, 0.025);
      if (mirrorMsg) mirrorMsg.textContent = '镜子里的人笑了。';
      window.setTimeout(() => { if (keyInput) keyInput.focus(); }, 320);
      return;
    }
    shake(lockMirror);
    if (mirrorMsg) mirrorMsg.textContent = '她笑了。你说错了。';
    ping(180, 0.3, 0.02);
  }

  if (mirrorSubmit) mirrorSubmit.addEventListener('click', submitMirror);
  if (mirrorInput) {
    mirrorInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        submitMirror();
      }
    });
  }

  /* ---------- hidden lock: the lamp ---------- */
  function submitHidden() {
    const value = hiddenInput ? normalizeAnswer(hiddenInput.value) : '';
    if (value === '你' || value === 'you' || value === '是你') {
      hiddenOpen = true;
      storage.set('lucia2.hidden', true);
      renderLog();
      updateUI();
      ping(620, 1.1, 0.028);
      if (hiddenMsg) hiddenMsg.textContent = '灯是你关的。';
      return;
    }
    shake(lockHidden);
    if (hiddenMsg) hiddenMsg.textContent = '她记得你关过灯。';
    ping(170, 0.3, 0.02);
  }

  if (hiddenSubmit) hiddenSubmit.addEventListener('click', submitHidden);
  if (hiddenInput) {
    hiddenInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        submitHidden();
      }
    });
  }

  /* ---------- lock 03: door ---------- */
  function vigenereDecrypt(cipher, key) {
    const cleanKey = key.toUpperCase().replace(/[^A-Z]/g, '');
    if (!cleanKey) return '';
    let keyIndex = 0;
    let output = '';
    for (const char of cipher.toUpperCase()) {
      if (char >= 'A' && char <= 'Z') {
        const value = (char.charCodeAt(0) - 65 - (cleanKey.charCodeAt(keyIndex % cleanKey.length) - 65) + 26) % 26;
        output += String.fromCharCode(value + 65);
        keyIndex += 1;
      } else {
        output += char;
      }
    }
    return output;
  }

  function submitKey() {
    if (!keyInput || doorOpen) return;
    const raw = keyInput.value.trim();
    const normalized = raw === '露西亚' ? 'LUCIA' : raw.toUpperCase().replace(/[^A-Z]/g, '');
    if (normalized === 'LUCIA') {
      doorOpen = true;
      storage.set('lucia2.door', true);
      if (doorPlain) {
        doorPlain.hidden = false;
        doorPlain.textContent = vigenereDecrypt(CIPHER, normalized);
      }
      if (keyMsg) keyMsg.textContent = 'LOCK 03 / OPEN';
      renderLog();
      updateUI();
      doorSound();
      runFlash('HOST ACCEPTED', 800, () => {
        if (openDoorBtn) openDoorBtn.focus();
      });
      return;
    }
    shake(lockDoor);
    if (keyMsg) keyMsg.textContent = 'KEY REJECTED';
    ping(150, 0.3, 0.02);
  }

  if (keySubmit) keySubmit.addEventListener('click', submitKey);
  if (keyInput) {
    keyInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        submitKey();
      }
    });
  }

  /* ---------- modal / shutdown / host ---------- */
  const modal = $('#dream-modal');
  const shutdown = $('#shutdown');
  let lastFocused = null;

  function updateHostFile() {
    const now = new Date();
    const elapsed = Math.max(1, Math.round((Date.now() - pageStartedAt) / 1000));
    const minutes = Math.floor(elapsed / 60);
    const seconds = elapsed % 60;
    const duration = minutes > 0 ? `${minutes} 分 ${seconds} 秒` : `${seconds} 秒`;
    const looks = Math.max(9, glanceCount * 4 + Math.round(elapsed / 15) + fragments.size * 2);

    const ua = navigator.userAgent;
    const browser = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : '浏览器';
    const os = /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'macOS' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : '你的系统';

    if (hostTime) hostTime.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
    if (hostScreen) hostScreen.textContent = `${window.screen.width} × ${window.screen.height}`;
    if (hostBrowser) hostBrowser.textContent = `${browser} / ${os}`;
    if (hostDuration) hostDuration.textContent = duration;
    if (hostGlances) hostGlances.textContent = String(looks);
  }

  function openDreamModal() {
    if (!modal || !doorOpen) return;
    updateUI();
    updateHostFile();
    lastFocused = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    const close = $('.modal-close', modal);
    if (close) window.setTimeout(() => close.focus(), 60);
  }

  function closeDreamModal(restoreFocus = true) {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    if (restoreFocus && lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  }

  function setHosted() {
    hosted = true;
    storage.set('lucia2.hosted', true);
    applyLamp(true);
    updateUI();
    if (hostFlag) hostFlag.hidden = false;
    document.body.classList.add('hosted');

    const heroSub = $('.hero-sub');
    const heroLede = $('.hero-lede');
    if (heroSub) heroSub.innerHTML = '欢迎回来。<br />现在你也住在这里了。';
    if (heroLede) heroLede.textContent = '灯是你关的。房间现在是你的了。';

    window.setTimeout(() => {
      window.scrollTo({ top: 0, behavior: (reducedMotion.matches || staticMode) ? 'auto' : 'smooth' });
      showWhisper('现在，轮到你被介绍了。', 3600);
    }, 500);
  }

  /* ---------- fake camera permission ---------- */
  function setCameraState(state) {
    cameraState = state;
    storage.set('lucia2.camera', state);
    updateUI();
  }

  function hidePermission() {
    if (!permission) return;
    permission.hidden = true;
    permission.setAttribute('aria-hidden', 'true');
  }

  function showPermission() {
    if (!permission) return;
    permission.hidden = false;
    permission.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    window.setTimeout(() => { if (permissionAllow) permissionAllow.focus(); }, 50);
  }

  function showCameraFeed(done) {
    if (!cameraFeed || reducedMotion.matches || staticMode) {
      if (done) done();
      return;
    }
    cameraFeed.hidden = false;
    window.setTimeout(() => {
      cameraFeed.hidden = true;
      if (done) done();
    }, 1600);
  }

  if (openDoorBtn) {
    openDoorBtn.addEventListener('click', () => {
      doorSound();
      if (!cameraState) {
        showPermission();
        return;
      }
      showFaceFlash(openDreamModal);
    });
  }

  if (permissionAllow) {
    permissionAllow.addEventListener('click', () => {
      hidePermission();
      setCameraState('allowed');
      showCameraFeed(() => showFaceFlash(openDreamModal));
    });
  }

  if (permissionDeny) {
    permissionDeny.addEventListener('click', () => {
      hidePermission();
      setCameraState('denied');
      showFaceFlash(openDreamModal);
    });
  }

  if (modal) {
    $$('[data-close-modal]', modal).forEach((el) => {
      el.addEventListener('click', () => closeDreamModal());
    });

    modal.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        closeDreamModal();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = $$('button, a[href], input, [tabindex]:not([tabindex="-1"])', modal)
        .filter((el) => !el.disabled && el.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }

  const stayBtn = $('#stay-btn');
  if (stayBtn) {
    stayBtn.addEventListener('click', () => {
      closeDreamModal(false);
      setHosted();
      toast('HOST: YOU', 3200);
    });
  }

  const closePage = $('#close-page');
  if (closePage) {
    closePage.addEventListener('click', () => {
      closeDreamModal(false);
      if (shutdown) {
        shutdown.hidden = false;
        shutdown.setAttribute('aria-hidden', 'false');
        document.body.classList.add('modal-open');
        window.setTimeout(() => {
          if (shutdownReturn) shutdownReturn.focus();
        }, 60);
      }
    });
  }

  const shutdownReturn = $('#shutdown-return');
  if (shutdownReturn) {
    shutdownReturn.addEventListener('click', () => {
      if (shutdown) {
        shutdown.hidden = true;
        shutdown.setAttribute('aria-hidden', 'true');
      }
      document.body.classList.remove('modal-open');
      setHosted();
      toast('HOST: YOU', 3200);
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (permission && !permission.hidden) {
      hidePermission();
      document.body.classList.remove('modal-open');
      return;
    }
    if (modal && !modal.hidden) closeDreamModal();
  });

  /* ---------- the return ---------- */
  let returnTimer = 0;
  let hiddenAt = 0;

  function showReturnNote(title, sub = '') {
    if (!returnNote) return;
    window.clearTimeout(returnTimer);
    const heading = $('p', returnNote);
    const detail = $('span', returnNote);
    if (heading) heading.textContent = title;
    if (detail) detail.textContent = sub;
    returnNote.hidden = false;
    window.requestAnimationFrame(() => returnNote.classList.add('is-on'));
    returnTimer = window.setTimeout(() => {
      returnNote.classList.remove('is-on');
      window.setTimeout(() => { returnNote.hidden = true; }, 500);
    }, 5600);
  }

  window.addEventListener('pagehide', () => {
    if (hosted) storage.set('lucia2.returned', true);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (hosted) hiddenAt = Date.now();
      return;
    }
    if (hosted && hiddenAt && Date.now() - hiddenAt > 3500) {
      hiddenAt = 0;
      showReturnNote('你刚才去哪了。', 'HOST: YOU');
    }
  });

  if (hosted && storage.get('lucia2.returned', false) === true) {
    storage.set('lucia2.returned', false);
    window.setTimeout(() => showReturnNote('你回来了。', '我说过，我在你这边。'), 1200);
  }

  /* ---------- clear cache ---------- */
  const resetBtn = $('#reset-page');
  let resetArmed = false;
  let resetTimer = 0;
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (!resetArmed) {
        resetArmed = true;
        toast('再点一次。忘掉她。', 2800);
        window.clearTimeout(resetTimer);
        resetTimer = window.setTimeout(() => { resetArmed = false; }, 3200);
        return;
      }
      ['lucia2.fragments', 'lucia2.code', 'lucia2.mirror', 'lucia2.door', 'lucia2.hidden', 'lucia2.hosted', 'lucia2.camera', 'lucia2.lampOff', 'lucia2.returned'].forEach(storage.remove);
      window.location.reload();
    });
  }

  /* ---------- restore ---------- */
  if (doorOpen && doorPlain) {
    doorPlain.hidden = false;
    doorPlain.textContent = ANSWER_PLAIN;
  }
  renderLog();
  updateUI();

  if (hosted) {
    applyLamp(true);
    document.body.classList.add('hosted');
    if (hostFlag) hostFlag.hidden = false;
    const heroSub = $('.hero-sub');
    const heroLede = $('.hero-lede');
    if (heroSub) heroSub.innerHTML = '欢迎回来。<br />现在你也住在这里了。';
    if (heroLede) heroLede.textContent = '灯是你关的。房间现在是你的了。';
  }
})();

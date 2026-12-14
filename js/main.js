(() => {
  'use strict';

  const root = document.documentElement;
  const hero = document.getElementById('hero');
  const wrap = document.getElementById('wrap');
  const seal = document.getElementById('seal');
  const polaroid = document.getElementById('polaroid');
  const inner = document.getElementById('polaroidInner');
  const letter = document.getElementById('letter');
  const line1 = document.getElementById('line1');
  const line2 = document.getElementById('line2');

  if (!hero || !wrap || !seal || !polaroid || !letter || !line1 || !line2) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const K = reduceMotion ? 0.05 : 1;           // escala de tiempo de la secuencia
  const QUESTION_DELAY = reduceMotion ? 1400 : 3800;

  const after = (ms, fn) => window.setTimeout(fn, ms * K);

  /* Estado: cada paso ocurre una sola vez ---------------------------------- */
  let opened = false;
  let done = false;
  let phraseShown = false;
  let questionShown = false;
  let scrollingToLetter = false;

  /* Arranque: siempre desde arriba y con el scroll bloqueado hasta abrir --- */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);
  root.classList.add('locked');

  const blockWhileLocked = (e) => {
    if (root.classList.contains('locked')) e.preventDefault();
  };
  document.addEventListener('touchmove', blockWhileLocked, { passive: false });
  document.addEventListener('wheel', blockWhileLocked, { passive: false });
  document.addEventListener('keydown', (e) => {
    if (!root.classList.contains('locked')) return;
    if ([' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'End', 'Home'].includes(e.key) &&
        document.activeElement !== seal) {
      e.preventDefault();
    }
  });

  /* 1 → 4. Apertura del sobre y aparición de la Polaroid ------------------- */
  const openEnvelope = () => {
    if (opened) return;
    opened = true;

    seal.setAttribute('aria-disabled', 'true');
    seal.tabIndex = -1;
    seal.blur();

    wrap.classList.add('is-opening');                    // sello + solapas
    after(1550, () => wrap.classList.add('is-rising'));  // la foto asoma
    after(2650, () => wrap.classList.add('is-settled')); // pasa al frente
    after(4500, finishOpening);
  };

  const finishOpening = () => {
    if (done) return;
    done = true;

    hero.classList.add('is-done');
    root.classList.remove('locked');                     // ya se puede desplazar

    polaroid.setAttribute('role', 'button');
    polaroid.setAttribute('aria-label', 'Fotografía. Tocá para continuar');
    polaroid.tabIndex = 0;

    observeLetter();
    enableTilt();
  };

  seal.addEventListener('click', openEnvelope);

  /* 5. Tocar la foto o desplazarse -> frase -------------------------------- */
  const goToLetter = () => {
    if (!done || scrollingToLetter) return;
    scrollingToLetter = true;

    const top = letter.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });

    // libera el seguro cuando termina el desplazamiento (o tras un tiempo máximo)
    window.setTimeout(() => { scrollingToLetter = false; }, reduceMotion ? 100 : 1400);
  };

  polaroid.addEventListener('click', goToLetter);
  polaroid.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      goToLetter();
    }
  });

  /* 6 → 7. Revelar la primera frase y, después de unos segundos, la pregunta */
  const showPhrase = () => {
    if (phraseShown) return;
    phraseShown = true;

    hero.classList.add('is-away');
    line1.classList.add('is-in');

    window.setTimeout(showQuestion, QUESTION_DELAY);
  };

  const showQuestion = () => {
    if (questionShown) return;
    questionShown = true;
    line2.classList.add('is-in');
  };

  function observeLetter() {
    if (!('IntersectionObserver' in window)) {
      // Respaldo sencillo: cualquier desplazamiento revela la frase
      const onScroll = () => {
        if (window.scrollY > 24) {
          window.removeEventListener('scroll', onScroll);
          showPhrase();
        }
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      return;
    }

    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          showPhrase();
          io.disconnect();
          break;
        }
      }
    }, { threshold: 0.12 });

    io.observe(letter);
  }

  /* Profundidad sutil de la Polaroid con mouse (no se usa en touch) -------- */
  function enableTilt() {
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!canHover || reduceMotion || !inner) return;

    let frame = 0;
    let nextX = 0;
    let nextY = 0;

    const apply = () => {
      frame = 0;
      inner.style.setProperty('--rx', nextX.toFixed(2) + 'deg');
      inner.style.setProperty('--ry', nextY.toFixed(2) + 'deg');
    };

    hero.addEventListener('pointermove', (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      const r = polaroid.getBoundingClientRect();
      const px = (e.clientX - (r.left + r.width / 2)) / window.innerWidth;
      const py = (e.clientY - (r.top + r.height / 2)) / window.innerHeight;
      nextY = Math.max(-1, Math.min(1, px * 2)) * 4;
      nextX = Math.max(-1, Math.min(1, py * 2)) * -4;
      if (!frame) frame = window.requestAnimationFrame(apply);
    }, { passive: true });

    hero.addEventListener('pointerleave', () => {
      nextX = 0;
      nextY = 0;
      if (!frame) frame = window.requestAnimationFrame(apply);
    });
  }
})();

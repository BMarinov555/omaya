// Къща за гости „Омая“ – макет
// 1) небето (цветът на страницата) следва часа на главата, която е на екрана
// 2) запитването сглобява готово съобщение за домакина (няма сървър зад формата)
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ?static оставя всяка секция със своя цвят (за преглед на цялата страница наведнъж)
  if (new URLSearchParams(location.search).has('static')) root.classList.remove('js');
  const live = root.classList.contains('js');

  /* ── 1. Сцени ── */
  const sections = [...document.querySelectorAll('main > section[data-scene]')];
  const clock = document.querySelector('.clock__t');
  const navLinks = [...document.querySelectorAll('.bar__nav a')];
  const FIELDS = { hero: '#1c64a6', noon: '#1c64a6', golden: '#8a3f31', dusk: '#343b70', night: '#071613', ember: '#2a1610', morning: '#dde8ee', booking: '#1c64a6' };
  // коя връзка от менюто свети за всяка глава
  const NAV = { noon: '#noon', golden: '#noon', dusk: '#noon', night: '#noon', ember: '#rooms', morning: '#morning', booking: '#booking' };
  let scene = root.dataset.scene;
  let shown = clock ? clock.textContent : '';
  let swap = 0;

  function showTime(t) {
    if (!clock || t === shown) return;
    shown = t;
    clearTimeout(swap);
    if (reduce) { clock.textContent = t; return; }
    clock.classList.remove('is-rolling');
    void clock.offsetWidth;                     // рестартира анимацията
    clock.classList.add('is-rolling');
    swap = setTimeout(() => { clock.textContent = t; }, 200);
  }

  function setScene(el) {
    if (el.dataset.scene === scene) return;
    scene = el.dataset.scene;
    root.dataset.scene = scene;
    showTime(el.dataset.time);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = FIELDS[scene] || FIELDS.noon;
    const target = NAV[el.id] || '';
    navLinks.forEach(a => {
      const on = a.getAttribute('href') === target;
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }

  let queued = false;
  function onScroll() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      root.classList.toggle('at-top', scrollY < 16);   // лентата е прозрачна само най-горе
      if (!live || !sections.length) return;
      const edge = innerHeight * 0.7;                   // небето се сменя, щом новото заглавие влезе в екрана
      let current = sections[0];
      for (const s of sections) {
        if (s.getBoundingClientRect().top <= edge) current = s; else break;
      }
      setScene(current);
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ── 2. Запитване ── */
  const form = document.getElementById('ask');
  if (!form) return;
  const err = form.querySelector('.ask__error');
  const out = form.querySelector('.ask__out');
  const text = form.querySelector('textarea');
  const status = form.querySelector('.ask__status');
  const from = form.elements.from, to = form.elements.to;
  const sms = form.querySelector('[data-sms]');
  const viber = form.querySelector('[data-viber]');
  const wa = form.querySelector('[data-wa]');

  const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const today = new Date();
  from.min = iso(today);
  to.min = iso(new Date(today.getTime() + 864e5));
  from.addEventListener('change', () => {
    if (!from.value) return;
    const next = new Date(from.value); next.setDate(next.getDate() + 1);
    to.min = iso(next);
    if (to.value && to.value <= from.value) to.value = '';
  });

  const bg = v => { const [y, m, d] = v.split('-'); return `${d}.${m}.${y}`; };
  const nightsWord = n => (n === 1 ? 'една нощувка' : `${n} нощувки`);

  function fail(msg, field) {
    err.textContent = msg; err.hidden = false; out.hidden = true;
    if (field) field.focus();
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!from.value) return fail('Изберете дата на настаняване.', from);
    if (from.value < from.min) return fail('Датата на настаняване е минала. Изберете друга.', from);
    if (!to.value) return fail('Изберете дата на напускане.', to);
    const nights = Math.round((new Date(to.value) - new Date(from.value)) / 864e5);
    if (nights < 1) return fail('Напускането трябва да е поне ден след настаняването.', to);
    err.hidden = true;

    const guests = form.elements.guests.value;
    const name = form.elements.name.value.trim();
    text.value =
      `Здравейте! Интересувам се от къща „Омая“ за ${guests} гости ` +
      `от ${bg(from.value)} до ${bg(to.value)} (${nightsWord(nights)}). ` +
      `Свободна ли е и каква е цената?` + (name ? `\n${name}` : '');
    const body = encodeURIComponent(text.value);
    if (sms) sms.href = 'sms:+359877601036?&body=' + body;
    if (viber) viber.href = 'viber://chat?number=%2B359877601036&draft=' + body;
    if (wa) wa.href = 'https://wa.me/359877601036?text=' + body;
    status.textContent = '';
    out.hidden = false;
    out.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  });

  form.querySelector('[data-copy]').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(text.value);
      status.textContent = 'Копирано. Поставете го в съобщение до 0877 601 036.';
    } catch {
      text.focus(); text.select();
      status.textContent = 'Текстът е маркиран. Копирайте го с Ctrl+C или с дълго натискане.';
    }
  });
})();

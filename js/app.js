const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, cls = '', text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text });
const money = (n) => '$' + n.toLocaleString('es-MX');

/* ---------- Datos de ejemplo ---------- */
const BARBERS = ['Leo', 'Beto', 'Iván'];
const SERVICES = [['Corte', 200], ['Perfilado', 120]];
const HOURS = Array.from({ length: 9 }, (_, i) => `${11 + i}:00`);
const TAKEN = [
  ['Carlos', 0, 0], ['Memo', 0, 2], ['Toño', 0, 3], ['Raúl', 0, 6], ['Diego', 1, 1], ['Hugo', 1, 2],
  ['Paco', 1, 5], ['Luis', 1, 7], ['Omar', 2, 0], ['Saúl', 2, 3], ['Aldo', 2, 4],
];
const room = BARBERS.map(() => HOURS.map(() => null));
for (const [who, b, h] of TAKEN) room[b][h] = { who, service: 0, state: 'Confirmada' };
const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);
const dateText = tomorrow.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });

const pick = { barber: 0, service: 0, hour: 4 };
let mine = null;
let open = [1, 1];

/* ---------- Agendar ---------- */
function options(box, name, items, value, off = () => false) {
  box.replaceChildren(...items.map((text, i) => {
    const label = el('label');
    const input = Object.assign(el('input'), { type: 'radio', name, value: String(i), checked: i === value, disabled: off(i) });
    label.append(input, el('span', '', text));
    return label;
  }));
}
function drawHours() {
  const busy = (i) => Boolean(room[pick.barber][i]) && room[pick.barber][i] !== mine;
  if (busy(pick.hour)) pick.hour = Math.max(0, HOURS.findIndex((_, i) => !busy(i)));
  options($('hours'), 'hour', HOURS, pick.hour, busy);
}
function drawTicket() {
  $('t-hour').textContent = HOURS[pick.hour];
  $('t-date').textContent = dateText;
  $('t-who').textContent = $('who').value.trim() || 'Tu nombre';
  $('t-barber').textContent = BARBERS[pick.barber];
  $('t-service').textContent = SERVICES[pick.service][0];
  $('t-price').textContent = money(SERVICES[pick.service][1]);
}
function reopen() {
  $('ticket').classList.remove('done');
  $('t-state').textContent = 'Sin apartar';
  $('go').textContent = mine ? 'Cambiar mi cita' : 'Apartar mi lugar';
  drawTicket();
}
options($('barbers'), 'barber', BARBERS, 0);
options($('services'), 'service', SERVICES.map(([n, p]) => `${n} ${money(p)}`), 0);
drawHours();
drawTicket();
$('form').addEventListener('change', (e) => {
  if (!(e.target.name in pick)) return;
  pick[e.target.name] = Number(e.target.value);
  if (e.target.name === 'barber') drawHours();
  reopen();
});
$('who').addEventListener('input', reopen);
$('form').addEventListener('submit', (e) => {
  e.preventDefault();
  const who = $('who').value.trim();
  if (!who) { $('who').focus(); return; }
  const taken = room[pick.barber][pick.hour];
  if (taken && taken !== mine) return;
  for (const r of room) r.forEach((x, i) => { if (x && x === mine) r[i] = null; });
  mine = { who, service: pick.service, state: 'Por confirmar' };
  room[pick.barber][pick.hour] = mine;
  open = [pick.barber, pick.hour];
  $('ticket').classList.add('done');
  $('t-state').textContent = 'Por confirmar';
  $('go').textContent = 'Lugar apartado';
  drawRoom(true);
  if (innerWidth <= 760) $('ticket').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
});
const stage = $('ticket').parentElement;
stage.addEventListener('pointermove', (e) => {
  if (calm || e.pointerType === 'touch') return;
  const r = stage.getBoundingClientRect();
  $('ticket').style.setProperty('--y', `${((e.clientX - r.left) / r.width - 0.5) * 26}deg`);
  $('ticket').style.setProperty('--x', `${(0.5 - (e.clientY - r.top) / r.height) * 18}deg`);
});
stage.addEventListener('pointerleave', () => $('ticket').removeAttribute('style'));

/* ---------- Agenda del dueño ---------- */
const NEXT = { 'Por confirmar': 'Confirmada', Confirmada: 'En la barbería', 'En la barbería': 'En corte', 'En corte': 'Terminada' };
const VERB = { 'Por confirmar': 'Confirmar', Confirmada: 'Ya llegó', 'En la barbería': 'Empezar corte', 'En corte': 'Terminar' };

function drawRoom(pop = false) {
  const all = room.flat();
  const booked = all.filter(Boolean);
  $('s-n').textContent = booked.length;
  $('s-f').textContent = all.length - booked.length;
  $('s-m').textContent = money(booked.reduce((s, x) => s + SERVICES[x.service][1], 0));
  const cells = HOURS.map((h, i) => {
    const c = el('span', 'h', h);
    c.style.setProperty('--i', i);
    return c;
  });
  room.forEach((row, j) => {
    const name = el('span', 'b', BARBERS[j]);
    name.style.setProperty('--j', j);
    cells.push(name);
    row.forEach((x, i) => {
      const own = x !== null && x === mine;
      const cls = ['seat', !x && 'free', own && 'mine', x?.state === 'Terminada' && 'ok', own && pop && 'pop'];
      const s = el('button', cls.filter(Boolean).join(' '), x ? x.who : 'Libre');
      s.type = 'button';
      s.style.setProperty('--i', i);
      s.style.setProperty('--j', j);
      s.dataset.at = `${j},${i}`;
      s.setAttribute('aria-label', `${x ? `${x.who}, ${x.state}` : 'Libre'}, ${HOURS[i]} con ${BARBERS[j]}`);
      s.setAttribute('aria-pressed', String(open[0] === j && open[1] === i));
      cells.push(s);
    });
  });
  $('seats').replaceChildren(...cells);
  drawSheet();
}
function drawSheet(message = false) {
  const [j, i] = open;
  const x = room[j][i];
  const acts = el('div', 'acts');
  const act = (text, cls, run) => {
    const b = el('button', `btn ${cls}`, text);
    b.type = 'button';
    b.onclick = () => { run(); $('sheet').querySelector('button')?.focus({ preventScroll: true }); };
    acts.append(b);
  };
  const out = [el('p', '', `${HOURS[i]} con ${BARBERS[j]}`)];
  if (!x) {
    out.push(el('h3', '', 'Asiento libre'), el('p', '', '¿Te llamaron por teléfono? Apártalo tú.'));
    act('Apartar para un cliente', '', () => {
      room[j][i] = { who: 'Cliente', service: 0, state: 'Confirmada' };
      drawHours();
      if (!$('ticket').classList.contains('done')) drawTicket();
      drawRoom();
    });
  } else {
    const [service, price] = SERVICES[x.service];
    out.push(el('h3', '', x.who), el('p', '', `${service}, ${money(price)}. ${x.state}.`));
    if (message) {
      out.push(el('p', 'msg', `Hola, ${x.who}. Te esperamos mañana a las ${HOURS[i]} con ${BARBERS[j]} en Barbería Central. Confirma o cambia tu cita en este enlace.`));
    }
    if (NEXT[x.state]) act(VERB[x.state], '', () => { x.state = NEXT[x.state]; drawRoom(); });
    if (!message && (x.state === 'Por confirmar' || x.state === 'Confirmada')) act('Recordar por WhatsApp', 'ghost', () => drawSheet(true));
  }
  $('sheet').replaceChildren(...out, acts);
}
$('seats').addEventListener('click', (e) => {
  const at = e.target.closest('.seat')?.dataset.at;
  if (!at) return;
  open = at.split(',').map(Number);
  drawRoom();
  $('seats').querySelector(`[data-at="${at}"]`).focus({ preventScroll: true });
  if (innerWidth <= 1000) $('sheet').scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
});
drawRoom();

/* ---------- Video ---------- */
const video = $('v');
$('play').addEventListener('click', () => { void video.play(); });
video.addEventListener('play', () => { $('play').hidden = true; video.controls = true; });
video.addEventListener('ended', () => { video.controls = false; video.load(); $('play').hidden = false; });

/* ---------- Poste 3D ---------- */
async function startPole() {
  const box = $('pole');
  const { createPole } = await import('./poste.js');
  const pole = createPole(box.querySelector('canvas'));
  const LEAN = -0.13;
  let spin = 0.6, speed = 0, tx = 0, tz = 0, aimX = 0, aimZ = 0, drag = null, seen = true, last = 0, scroll = scrollY;
  const draw = () => pole.render(spin, 0.08 + tx, LEAN + tz);
  const place = () => {
    const g = $('gap').getBoundingClientRect();
    box.style.left = g.width ? `${g.left + g.width / 2}px` : '';
    pole.size(box.clientWidth, box.clientHeight);
    draw();
  };
  new ResizeObserver(place).observe(box.parentElement);
  void document.fonts.ready.then(place);
  place();
  box.classList.add('on');
  box.addEventListener('pointerdown', (e) => { drag = e.clientX; box.setPointerCapture(e.pointerId); });
  box.addEventListener('pointermove', (e) => {
    if (drag === null) return;
    speed = (e.clientX - drag) * 0.6;
    spin += (e.clientX - drag) * 0.012;
    drag = e.clientX;
    if (calm) draw();
  });
  for (const t of ['pointerup', 'pointercancel']) box.addEventListener(t, () => { drag = null; });
  if (calm) return;
  box.parentElement.addEventListener('pointermove', (e) => {
    aimX = (e.clientY / innerHeight - 0.5) * 0.22;
    aimZ = (0.5 - e.clientX / innerWidth) * 0.12;
  });
  addEventListener('scroll', () => { speed += (scrollY - scroll) * 0.03; scroll = scrollY; }, { passive: true });
  const tick = (now) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    speed *= Math.exp(-dt * 2);
    if (drag === null) spin += dt * (0.7 + Math.max(-14, Math.min(14, speed)));
    tx += (aimX - tx) * dt * 4;
    tz += (aimZ - tz) * dt * 4;
    draw();
    if (seen) requestAnimationFrame(tick);
  };
  new IntersectionObserver(([e]) => {
    const was = seen;
    seen = e.isIntersecting;
    if (seen && !was) requestAnimationFrame(tick);
  }).observe(box);
  requestAnimationFrame(tick);
}
startPole().catch(() => {}); // Sin WebGL se queda la imagen del poste.

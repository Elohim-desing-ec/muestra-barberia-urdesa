// Hace de servidor dentro del navegador, solo para la demostración publicada.
// Cada visitante tiene su propia copia de los datos y se renueva cada día.
// El sitio real usa server.js, donde todos comparten las mismas reservas.
import config from './config.js';
import { generarDemo, CLAVE_DEMO, PIN_DEMO } from './demo.js';

const PASO = 30, CAJA = 'demo-barberia';
const p2 = (n) => String(n).padStart(2, '0');
const aMin = (h) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
const aHora = (m) => `${p2(Math.floor(m / 60))}:${p2(m % 60)}`;
const aFecha = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const sumar = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return aFecha(d); };
const ahora = () => { const d = new Date(); return { hoy: aFecha(d), min: d.getHours() * 60 + d.getMinutes() }; };
const azar = (n) => { const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; return Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => abc[x % abc.length]).join(''); };
const turnoDe = (f) => { const [a, m, d] = f.split('-').map(Number); const h = config.diasCerrados.includes(f) ? null : config.horario[new Date(a, m - 1, d).getDay()]; return h && h.map(aMin); };
const exigir = (ok, mensaje, estado = 400) => { if (!ok) throw Object.assign(new Error(mensaje), { estado }); };
const nombreDe = (v) => { const n = String(v ?? '').trim(); exigir(n.length >= 2, 'Escribe tu nombre.'); return n.slice(0, 60); };
const telefonoDe = (v) => { const t = String(v ?? '').replace(/\D/g, ''); exigir(t.length >= 7 && t.length <= 15, 'Escribe un teléfono válido, solo números.'); return t; };
const pinDe = (v) => { exigir(/^\d{4}$/.test(v ?? ''), 'El PIN son 4 números.'); return v; };

let memoria = null;
function leer() {
  const { hoy, min } = ahora();
  let b = memoria;
  try { b = JSON.parse(localStorage.getItem(CAJA)) ?? b; } catch { /* sin almacenamiento: se usa la memoria */ }
  if (b?.dia === hoy) return b;
  const d = generarDemo({ config, dias: Array.from({ length: 21 }, (_, i) => sumar(i)), turnoDe, hoy, min, paso: PASO });
  b = { dia: hoy, panel: false,
    reservas: d.reservas.map((r, i) => ({ ...r, id: i + 1, token: azar(20) })),
    tarjetas: d.tarjetas.map((t) => ({ ...t, sellos: Array(t.sellos).fill(hoy), codigo: azar(6), token: azar(20), pin: PIN_DEMO })) };
  try { localStorage.removeItem('reservas'); localStorage.removeItem('tarjeta'); } catch { /* igual */ }
  guardar(b);
  return b;
}
function guardar(b) { memoria = b; try { localStorage.setItem(CAJA, JSON.stringify(b)); } catch { /* igual */ } }

const verTarjeta = (t) => ({ codigo: t.codigo, nombre: t.nombre, sellos: [...t.sellos], meta: config.tarjeta.sellos, premio: config.tarjeta.premio });
const activas = (b) => b.reservas.filter((r) => r.estado !== 'cancelada');
const cancelar = (r) => { exigir(r.estado === 'pendiente', 'Esta reserva ya no se puede cancelar.', 409); r.estado = 'cancelada'; };

const crearTarjeta = (b, c) => {
  const t = { nombre: nombreDe(c.nombre), telefono: telefonoDe(c.telefono), pin: pinDe(c.pin), sellos: [], codigo: azar(6), token: azar(20) };
  exigir(!b.tarjetas.some((x) => x.telefono === t.telefono), 'Ese teléfono ya tiene tarjeta. Ábrela con tu PIN.', 409);
  b.tarjetas.push(t); return t;
};

const rutas = {
  'GET /api/config': () => ({ ...config, demo: true, paso: PASO }),
  'GET /api/disponibilidad': (b, { q }) => {
    const { hoy, min } = ahora(), ocupados = {};
    for (const r of activas(b)) if (r.barbero === q.get('barbero') && r.fecha >= hoy) for (let m = r.inicio; m < r.inicio + r.minutos; m += PASO) (ocupados[r.fecha] ??= []).push(m);
    return { hoy, ahora: min, hasta: sumar(config.diasMaximos), ocupados };
  },
  'POST /api/reservas': (b, { c }) => {
    const s = config.servicios.find((x) => x.id === c.servicio), quien = config.barberos.find((x) => x.id === c.barbero);
    exigir(s, 'Elige un servicio.'); exigir(quien, 'Elige un barbero.'); exigir(c.fecha && c.hora, 'Elige una hora.');
    const nombre = nombreDe(c.nombre), telefono = telefonoDe(c.telefono), inicio = aMin(c.hora), { hoy, min } = ahora(), turno = turnoDe(c.fecha);
    exigir(turno && inicio >= turno[0] && inicio + s.minutos <= turno[1], 'Esa hora está fuera del horario.');
    exigir(c.fecha > hoy || (c.fecha === hoy && inicio > min), 'Esa hora ya pasó. Elige otra.');
    exigir(!activas(b).some((r) => r.barbero === quien.id && r.fecha === c.fecha && r.inicio < inicio + s.minutos && inicio < r.inicio + r.minutos), `Alguien acaba de reservar esa hora con ${quien.nombre}. Elige otra.`, 409);
    const n = b.reservas.filter((r) => r.telefono === telefono && r.estado === 'pendiente').length;
    exigir(n < config.reservasPorTelefono, `Ya tienes ${n} reservas pendientes con este teléfono.`, 409);
    const token = azar(20);
    b.reservas.push({ id: b.reservas.length + 1, token, nombre, telefono, servicio: s.id, estilo: (s.estilo && c.estilo) || null, barbero: quien.id, fecha: c.fecha, inicio, minutos: s.minutos, precio: s.precio, estado: 'pendiente' });
    return { token };
  },
  'POST /api/reservas/cancelar': (b, { c }) => { const r = b.reservas.find((x) => x.token === c.token); exigir(r, 'No encontramos esa reserva.', 404); cancelar(r); return { ok: true }; },
  'POST /api/tarjeta': (b, { c }) => ({ token: crearTarjeta(b, c).token }),
  'POST /api/tarjeta/abrir': (b, { c }) => {
    const tel = telefonoDe(c.telefono), pin = pinDe(c.pin), t = b.tarjetas.find((x) => x.telefono === tel && x.pin === pin);
    exigir(t, 'El teléfono o el PIN no coinciden.', 401); return { token: t.token };
  },
  'GET /api/tarjeta': (b, { h }) => { const t = b.tarjetas.find((x) => x.token === h['X-Tarjeta']); exigir(t, 'No encontramos tu tarjeta.', 404); return verTarjeta(t); },
  'POST /api/panel/entrar': (b, { c }) => { exigir(String(c.clave).trim() === CLAVE_DEMO, 'Clave incorrecta.', 401); b.panel = true; return { ok: true }; },
  'GET /api/panel/agenda': (b, { q }) => {
    let fecha = q.get('fecha');
    for (let i = 0; !fecha && i < 14; i++) if (turnoDe(sumar(i))) fecha = sumar(i);
    return { fecha, reservas: activas(b).filter((r) => r.fecha === fecha).sort((x, y) => x.inicio - y.inicio).map((r) => ({ ...r, hora: aHora(r.inicio), servicio: config.servicios.find((s) => s.id === r.servicio).nombre, estilo: config.cortes.find((x) => x.id === r.estilo)?.nombre ?? null })) };
  },
  'POST /api/panel/reserva': (b, { c }) => {
    const r = b.reservas.find((x) => x.id === c.id); exigir(r, 'No encontramos esa reserva.', 404);
    if (c.accion === 'cancelar') { cancelar(r); return { mensaje: 'Reserva cancelada. La hora quedó libre.' }; }
    exigir(r.estado === 'pendiente', 'Esa reserva ya estaba cerrada.', 409);
    r.estado = c.accion;
    if (c.accion === 'falto') return { mensaje: `${r.nombre} no vino. No se puso sello.` };
    const t = b.tarjetas.find((x) => x.telefono === r.telefono);
    if (!t) return { mensaje: `${r.nombre} atendido. Aún no tiene tarjeta de sellos.` };
    t.sellos.push(ahora().hoy); return { mensaje: `${r.nombre} atendido. Se puso un sello en su tarjeta.` };
  },
  'GET /api/panel/clientes': (b) => ({ clientes: b.tarjetas.map(({ codigo, nombre, telefono, sellos }) => ({ codigo, nombre, telefono, sellos: sellos.length })).reverse() }),
  'POST /api/panel/clientes': (b, { c }) => { const t = crearTarjeta(b, c); return { codigo: t.codigo, mensaje: `${t.nombre} quedó en la lista de clientes.` }; },
  'GET /api/panel/tarjeta': (b, { q }) => {
    const v = (q.get('q') ?? '').trim(), t = b.tarjetas.find((x) => x.codigo === v.toUpperCase() || x.telefono === v.replace(/\D/g, ''));
    exigir(t, 'No está en esta demostración. Las tarjetas de prueba solo existen en el navegador donde se crearon.', 404); return verTarjeta(t);
  },
  'POST /api/panel/tarjeta': (b, { c }) => {
    const t = b.tarjetas.find((x) => x.codigo === c.codigo), meta = config.tarjeta.sellos; exigir(t, 'No encontramos esa tarjeta.', 404);
    let mensaje;
    if (c.accion === 'sellar') { t.sellos.push(ahora().hoy); mensaje = 'Sello puesto.'; }
    else if (c.accion === 'quitar') { exigir(t.sellos.length, 'La tarjeta no tiene sellos.', 409); t.sellos.pop(); mensaje = 'Último sello quitado.'; }
    else if (c.accion === 'canjear') { exigir(t.sellos.length >= meta, 'La tarjeta todavía no está completa.', 409); t.sellos.splice(0, meta); mensaje = 'Premio entregado. La tarjeta empieza de nuevo.'; }
    else { t.pin = String(crypto.getRandomValues(new Uint16Array(1))[0] % 10000).padStart(4, '0'); mensaje = `PIN nuevo: ${t.pin}. Díselo al cliente.`; }
    return { mensaje, tarjeta: verTarjeta(t) };
  },
};

export async function api(metodo, ruta, c = {}, h = {}) {
  const u = new URL(ruta, 'http://local'), b = leer(), fn = rutas[`${metodo} ${u.pathname}`];
  exigir(fn, 'No existe.', 404);
  if (u.pathname.startsWith('/api/panel/') && !u.pathname.endsWith('/entrar')) exigir(b.panel, 'Entra con la clave del panel.', 401);
  const r = fn(b, { q: u.searchParams, c: c ?? {}, h });
  if (metodo === 'POST') guardar(b);
  return r;
}

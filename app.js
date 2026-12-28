import { $, esc, HEX, api, aDate, aFecha, aMin, aHora, fechaLarga, dibujarCarton } from './comun.js';

const cfg = await api('GET', '/api/config');
const precio = (n) => `${cfg.moneda}${n}`;
const duracion = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`);
const guardado = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };
const turnoDe = (f) => (cfg.diasCerrados.includes(f) ? null : cfg.horario[aDate(f).getDay()]);

/* ── Portada y textos ───────────────────────────── */
const FOCO = { mullet: '50% 40%', taper: '50% 40%', atras: '50% 40%', tijera: '50% 35%', rizos: '50% 45%' };
// Hexágono con el número de silla, o la foto si el barbero tiene una.
const cara = (b) => (b.foto ? `<span class="hex con-foto"><img src="img/${esc(b.foto)}" alt=""></span>` : `<span class="hex" aria-hidden="true">${HEX}<b>${esc(b.numero ?? b.nombre[0])}</b></span>`);
$('#lista-cortes').innerHTML = cfg.cortes.map((c) => `<li><button type="button" data-corte="${c.id}" class="foto-${c.id}">
  <span class="marco"><img src="img/${c.id}.jpg" alt="" loading="lazy" style="object-position:${FOCO[c.id] ?? '50% 30%'}"></span>
  <strong>${esc(c.nombre)}</strong><span class="detalle">${esc(c.detalle)}</span><span class="pedir">Reservar este corte</span></button></li>`).join('');
$('#lista-precios').innerHTML = cfg.servicios.map((s) => `<li><div><strong>${esc(s.nombre)}</strong><span>${esc(s.detalle)}. ${duracion(s.minutos)}</span></div><b>${esc(precio(s.precio))}</b></li>`).join('');
$('#lista-equipo').innerHTML = cfg.barberos.map((b) => `<li><button type="button" data-barbero="${b.id}">${cara(b)}<strong>${esc(b.nombre)}</strong><span class="pedir">Reservar</span></button></li>`).join('');
$('#nota-precios').hidden = !cfg.demo;
$('#nota-demo').hidden = !cfg.demo;
$('#muestra').hidden = !cfg.demo;
if (!cfg.demo) document.title = `${cfg.nombre}, barbería en Urdesa, Guayaquil`;
$('[data-pista]').hidden = !cfg.demo;
const NOMBRES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
$('#horario').innerHTML = [1, 2, 3, 4, 5, 6, 0].map((d) => `<div><dt>${NOMBRES[d]}</dt><dd>${cfg.horario[d] ? cfg.horario[d].join(' a ') : 'Cerrado'}</dd></div>`).join('');
$('#contacto').innerHTML = [esc(cfg.direccion), ...cfg.telefonos.map((t) => `<a href="tel:${esc(t.replace(/\D/g, '').replace(/^0/, '+593'))}">${esc(t)}</a>`), `<a href="${esc(cfg.instagram)}" target="_blank" rel="noopener">Instagram @chamos_barber</a>`].map((x) => `<span>${x}</span>`).join('');
$('#mapa').href = cfg.mapa;
$('#titulo-tarjeta').textContent = `Junta ${cfg.tarjeta.sellos} sellos y llévate ${cfg.tarjeta.premio.toLowerCase()}`;

/* ── WhatsApp ───────────────────────────────────── */
const enlaceWa = (lineas) => `https://wa.me/${cfg.whatsapp}?text=${encodeURIComponent(lineas.filter(Boolean).join('\n'))}`;
// La pestaña se abre en el mismo clic (después el navegador la bloquearía) y se llena cuando la reserva ya está guardada.
const abrirPestana = () => { if (!cfg.whatsapp) return null; const v = window.open('', '_blank'); if (v) v.opener = null; return v; };
const avisoReserva = (r, titulo) => enlaceWa([titulo, '', r.nombre && `Nombre: ${r.nombre}`, r.telefono && `Teléfono: ${r.telefono}`,
  `Servicio: ${cfg.servicios.find((s) => s.id === r.servicio)?.nombre ?? ''}`, r.estilo && `Corte: ${cfg.cortes.find((c) => c.id === r.estilo)?.nombre}`,
  `Barbero: ${cfg.barberos.find((b) => b.id === r.barbero)?.nombre ?? ''}`, `Día: ${fechaLarga(r.fecha)}`, `Hora: ${r.hora}`]);
$('#nota-wa').hidden = !cfg.whatsapp;

/* ── Reservas ───────────────────────────────────── */
const e = { servicio: cfg.servicios[0].id, estilo: '', barbero: cfg.barberos[0].id, fecha: null, hora: null };
let disp = null, mes = null;
const servicio = () => cfg.servicios.find((s) => s.id === e.servicio);
const barbero = () => cfg.barberos.find((b) => b.id === e.barbero);

const radio = (grupo, x, dentro) => `<label class="opcion"><input type="radio" name="${grupo}" value="${x.id}" ${e[grupo] === x.id ? 'checked' : ''}>${dentro}<i aria-hidden="true"></i></label>`;
$('#op-servicios').innerHTML = cfg.servicios.map((s) => radio('servicio', s, `<span><strong>${esc(s.nombre)}</strong><small>${esc(precio(s.precio))}, ${duracion(s.minutos)}</small></span>`)).join('');
$('#op-barberos').innerHTML = cfg.barberos.map((b) => radio('barbero', b, `${cara(b)}<span><strong>${esc(b.nombre)}</strong><small>${esc(b.detalle)}</small></span>`)).join('');
$('#estilo').innerHTML = `<option value="">Lo decido con el barbero</option>${cfg.cortes.map((c) => `<option value="${c.id}">${esc(c.nombre)}</option>`).join('')}`;

// Horas de un día: libres si caben todas las medias horas del servicio.
function horasDe(f) {
  const turno = turnoDe(f);
  if (!turno || !disp || f < disp.hoy || f > disp.hasta) return [];
  const [abre, cierra] = turno.map(aMin), tomadas = new Set(disp.ocupados[f]), lista = [];
  for (let m = abre; m < cierra; m += cfg.paso) {
    if (f === disp.hoy && m <= disp.ahora) continue;
    const ocupada = tomadas.has(m);
    let libre = m + servicio().minutos <= cierra;
    for (let x = m; x < m + servicio().minutos; x += cfg.paso) if (tomadas.has(x)) libre = false;
    lista.push({ hora: aHora(m), libre, ocupada });
  }
  return lista;
}
const hayLibres = (f) => horasDe(f).some((h) => h.libre);

function pintarCalendario() {
  $('#mes-nombre').textContent = mes.toLocaleDateString('es', { month: 'long', year: 'numeric' });
  const hoy = aDate(disp.hoy), fin = aDate(disp.hasta);
  $('#mes-antes').disabled = mes <= hoy;
  $('#mes-despues').disabled = new Date(mes.getFullYear(), mes.getMonth() + 1, 1) > fin;
  const huecos = (mes.getDay() + 6) % 7, total = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate();
  $('#dias').innerHTML = '<span></span>'.repeat(huecos) + Array.from({ length: total }, (_, i) => {
    const f = aFecha(new Date(mes.getFullYear(), mes.getMonth(), i + 1)), libre = hayLibres(f);
    return `<button type="button" data-fecha="${f}" ${libre ? '' : 'disabled'} aria-pressed="${f === e.fecha}" aria-label="${fechaLarga(f)}${libre ? '' : ', no disponible'}"${f === disp.hoy ? ' class="es-hoy"' : ''}>${i + 1}</button>`;
  }).join('');
}
function pintarHoras() {
  $('#ayuda-horas').textContent = e.fecha ? `Horas de ${barbero().nombre}, ${fechaLarga(e.fecha)}. Las tachadas ya están reservadas.` : 'Elige un día para ver las horas.';
  $('#horas').innerHTML = e.fecha ? horasDe(e.fecha).map((h) => `<button type="button" data-hora="${h.hora}" ${h.libre ? '' : 'disabled'} class="${h.ocupada ? 'ocupada' : ''}" aria-pressed="${h.hora === e.hora}" ${h.libre ? '' : `aria-label="${h.hora}, ${h.ocupada ? 'reservada' : 'no alcanza el tiempo'}" title="${h.ocupada ? 'Ya está reservada' : 'No alcanza el tiempo para este servicio'}"`}>${h.hora}</button>`).join('') : '';
}
function pintarResumen() {
  const s = servicio(), corte = cfg.cortes.find((c) => c.id === e.estilo), cuando = e.fecha && fechaLarga(e.fecha);
  $('#campo-estilo').hidden = !s.estilo;
  const filas = [['Servicio', s.nombre], s.estilo && ['Corte', corte?.nombre ?? 'Por decidir'], ['Barbero', barbero().nombre], ['Día', cuando ?? 'Sin elegir'], ['Hora', e.hora ? `${e.hora} a ${aHora(aMin(e.hora) + s.minutos)}` : 'Sin elegir']].filter(Boolean);
  $('#resumen').innerHTML = filas.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('') + `<div class="total"><dt>Total</dt><dd>${esc(precio(s.precio))}</dd></div>`;
  const listo = { servicio: s.nombre, barbero: barbero().nombre, fecha: e.hora ? `${aDate(e.fecha).toLocaleDateString('es', { day: 'numeric', month: 'short' })}, ${e.hora}` : 'Elige cuándo', confirmar: e.hora ? 'Pon tus datos' : 'Falta la hora' };
  document.querySelectorAll('[data-paso]').forEach((n) => { n.textContent = listo[n.dataset.paso]; });
  [...$('#pasos').children].forEach((li, i) => { li.classList.toggle('hecho', i < 2 || (i === 2 && !!e.hora)); li.classList.toggle('actual', i === (e.hora ? 3 : 2)); });
}
function pintar() {
  if (!disp) return;
  if (e.fecha && !hayLibres(e.fecha)) { e.fecha = null; e.hora = null; }
  if (e.hora && !horasDe(e.fecha).some((h) => h.hora === e.hora && h.libre)) {
    e.hora = null;
    $('#r-aviso').textContent = 'La hora que tenías elegida ya no está libre. Elige otra.';
  }
  // No repinta mientras se navega con teclado dentro de la rejilla, salvo que algo cambie de verdad.
  const foco = document.activeElement?.dataset ?? {}, sel = foco.fecha ? `[data-fecha="${foco.fecha}"]` : foco.hora ? `[data-hora="${foco.hora}"]` : null;
  pintarCalendario(); pintarHoras(); pintarResumen();
  if (sel) $(sel)?.focus({ preventScroll: true });
}
async function cargar() {
  const pedido = e.barbero;
  try {
    const d = await api('GET', `/api/disponibilidad?barbero=${encodeURIComponent(pedido)}`);
    if (pedido !== e.barbero) return;
    disp = d;
    if (!mes) { const h = aDate(d.hoy); mes = new Date(h.getFullYear(), h.getMonth(), 1); }
    if (!mes.elegido) {
      mes.elegido = true;
      for (let d2 = aDate(d.hoy); aFecha(d2) <= d.hasta; d2.setDate(d2.getDate() + 1)) if (hayLibres(aFecha(d2))) { e.fecha = aFecha(d2); mes = new Date(d2.getFullYear(), d2.getMonth(), 1); mes.elegido = true; break; }
    }
    pintar();
  } catch (x) { $('#r-aviso').textContent = x.message; }
}
$('#mesa').addEventListener('change', (ev) => {
  const { name, value, id } = ev.target;
  if (id === 'estilo') { e.estilo = value; pintarResumen(); return; }
  if (!name) return;
  e[name] = value; $('#r-aviso').textContent = '';
  if (name === 'barbero') { cargar(); } else pintar();
});
$('#mesa').addEventListener('click', (ev) => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.fecha) { e.fecha = b.dataset.fecha; e.hora = null; }
  else if (b.dataset.hora) e.hora = b.dataset.hora;
  else if (b.id === 'mes-antes' || b.id === 'mes-despues') { mes = new Date(mes.getFullYear(), mes.getMonth() + (b.id === 'mes-antes' ? -1 : 1), 1); mes.elegido = true; }
  else return;
  $('#r-aviso').textContent = ''; pintar();
});
$('#mesa').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const aviso = $('#r-aviso'), boton = $('#confirmar'), nombre = $('#r-nombre'), telefono = $('#r-telefono');
  if (!e.hora) { aviso.textContent = 'Primero elige una hora.'; return; }
  if (nombre.value.trim().length < 2) { aviso.textContent = 'Escribe tu nombre.'; nombre.focus(); return; }
  if (telefono.value.replace(/\D/g, '').length < 7) { aviso.textContent = 'Escribe tu teléfono.'; telefono.focus(); return; }
  boton.disabled = true; aviso.textContent = '';
  const pestana = abrirPestana();
  try {
    const datos = { servicio: e.servicio, estilo: servicio().estilo ? e.estilo : '', barbero: e.barbero, fecha: e.fecha, hora: e.hora, nombre: nombre.value.trim(), telefono: telefono.value.trim() };
    const { token } = await api('POST', '/api/reservas', datos);
    if (pestana) pestana.location.href = avisoReserva(datos, 'Hola, acabo de reservar en la web:');
    guardado('reservas', [...(guardado('reservas') ?? []), { ...datos, token }]);
    e.hora = null;
    pintarMias(token);
    $('#mis-reservas').scrollIntoView({ block: 'center' });
    if (!$('#t-telefono').value) { $('#t-nombre').value = nombre.value; $('#t-telefono').value = telefono.value; }
  } catch (x) {
    pestana?.close();
    if (x.estado === 409) await cargar();
    aviso.textContent = x.message;
  }
  boton.disabled = false;
  cargar();
});

function pintarMias(nueva) {
  const hoy = disp?.hoy ?? aFecha(new Date());
  const mias = (guardado('reservas') ?? []).filter((r) => r.fecha >= hoy).sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
  guardado('reservas', mias);
  $('#mis-reservas').innerHTML = mias.length ? `<h3>${nueva ? 'Reserva confirmada' : 'Tus reservas'}</h3><ul>${mias.map((r) => {
    const corte = cfg.cortes.find((c) => c.id === r.estilo)?.nombre;
    return `<li class="${r.token === nueva ? 'nueva' : ''}"><div><strong>${fechaLarga(r.fecha)}, ${esc(r.hora)}</strong><span>${esc(cfg.servicios.find((s) => s.id === r.servicio)?.nombre ?? '')}${corte ? ` (${esc(corte)})` : ''} con ${esc(cfg.barberos.find((b) => b.id === r.barbero)?.nombre ?? '')}</span></div><div class="hacer">${cfg.whatsapp ? `<a class="boton boton-luz" target="_blank" rel="noopener" href="${esc(avisoReserva(r, 'Hola, acabo de reservar en la web:'))}">Enviar por WhatsApp</a>` : ''}<button type="button" class="enlace" data-cancelar="${esc(r.token)}">Cancelar reserva</button></div></li>`;
  }).join('')}</ul><p class="aviso" role="alert"></p>` : '';
}
$('#mis-reservas').addEventListener('click', async (ev) => {
  const b = ev.target.closest('[data-cancelar]'); if (!b) return;
  if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = 'Sí, cancelar'; return; }
  const r = (guardado('reservas') ?? []).find((x) => x.token === b.dataset.cancelar), pestana = abrirPestana();
  try { await api('POST', '/api/reservas/cancelar', { token: b.dataset.cancelar }); if (pestana && r) pestana.location.href = avisoReserva(r, 'Hola, cancelé mi reserva:'); }
  catch (x) { pestana?.close(); if (![404, 409].includes(x.estado)) { $('#mis-reservas .aviso').textContent = x.message; return; } }
  guardado('reservas', (guardado('reservas') ?? []).filter((r) => r.token !== b.dataset.cancelar));
  pintarMias(); cargar();
});
$('#lista-cortes').addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-corte]'); if (!b) return;
  e.estilo = b.dataset.corte; $('#estilo').value = e.estilo;
  if (!servicio().estilo) { e.servicio = cfg.servicios.find((s) => s.estilo).id; $(`[name=servicio][value="${e.servicio}"]`).checked = true; }
  pintar(); $('#reservar').scrollIntoView();
});

// Antes y después de los rizos
$('#comparar input').addEventListener('input', (ev) => $('#comparar').style.setProperty('--x', `${ev.target.value}%`));
$('#pedir-rizos').addEventListener('click', () => {
  e.servicio = 'rizos'; $('[name=servicio][value=rizos]').checked = true;
  pintar(); $('#reservar').scrollIntoView();
});
$('#lista-equipo').addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-barbero]'); if (!b) return;
  e.barbero = b.dataset.barbero; $(`[name=barbero][value="${e.barbero}"]`).checked = true;
  cargar(); $('#reservar').scrollIntoView();
});

await cargar();
pintarMias();
{
  const hoy = disp?.hoy ?? aFecha(new Date()), min = disp?.ahora ?? 0, t = turnoDe(hoy);
  $('#estado-hoy').innerHTML = !t || min >= aMin(t[1]) ? 'Ahora cerrado.<br>Puedes reservar en línea.' : min < aMin(t[0]) ? `Hoy abrimos<br>a las ${t[0]}` : `Hoy abierto<br>hasta las ${t[1]}`;
  const igual = [1, 2, 3, 4, 5, 6].every((d) => String(cfg.horario[d]) === String(cfg.horario[1]));
  $('#horario-corto').innerHTML = igual && cfg.horario[1] ? `Lunes a sábado, ${cfg.horario[1].join(' a ')}${cfg.horario[0] ? `<br>Domingo, ${cfg.horario[0].join(' a ')}` : ''}` : '';
}

/* ── Tarjeta de sellos ──────────────────────────── */
let modo = 'crear', vistos = null;
const EJEMPLO = { nombre: 'Tu nombre', sellos: [1, 2, 3, 4], meta: cfg.tarjeta.sellos, premio: cfg.tarjeta.premio };
function sinTarjeta() {
  vistos = null;
  $('#sin-tarjeta').hidden = false; $('#con-tarjeta').hidden = true; $('#pie-carton').hidden = false;
  dibujarCarton($('#carton'), EJEMPLO, cfg.nombre);
}
async function verTarjeta() {
  const token = guardado('tarjeta');
  if (!token) return sinTarjeta();
  let t;
  try { t = await api('GET', '/api/tarjeta', null, { 'X-Tarjeta': token }); }
  catch (x) { if (x.estado === 404) { guardado('tarjeta', null); sinTarjeta(); } return; }
  if (t.sellos.length === vistos) return;
  dibujarCarton($('#carton'), t, cfg.nombre, vistos ?? Infinity);
  vistos = t.sellos.length;
  const faltan = t.meta - t.sellos.length;
  $('#estado-tarjeta').textContent = faltan <= 0 ? `Tarjeta completa: ${t.premio.toLowerCase()}. Pídelo en tu próxima visita.` : `Tienes ${t.sellos.length} de ${t.meta}. ${faltan === 1 ? 'Te falta 1 sello.' : `Te faltan ${faltan} sellos.`}`;
  $('#codigo-tarjeta').textContent = t.codigo;
  $('#wa-tarjeta').hidden = !cfg.whatsapp;
  $('#wa-tarjeta').textContent = faltan <= 0 ? 'Pedir mi premio por WhatsApp' : 'Escribir por WhatsApp';
  $('#wa-tarjeta').href = enlaceWa([faltan <= 0 ? `Hola, completé mi tarjeta de sellos y quiero mi premio: ${t.premio.toLowerCase()}.` : 'Hola, te escribo por mi tarjeta de sellos.', '', `Nombre: ${t.nombre}`, `Código: ${t.codigo}`, `Sellos: ${Math.min(t.sellos.length, t.meta)} de ${t.meta}`]);
  const q = qrcode(0, 'M'); q.addData(new URL(`panel.html?tarjeta=${t.codigo}`, location.href).href); q.make();
  $('#qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  $('#sin-tarjeta').hidden = true; $('#con-tarjeta').hidden = false; $('#pie-carton').hidden = true;
}
$('.cambio').addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-modo]'); if (!b) return;
  modo = b.dataset.modo;
  document.querySelectorAll('[data-modo]').forEach((x) => x.setAttribute('aria-pressed', x === b));
  $('#campo-t-nombre').hidden = modo === 'abrir';
  $('#texto-pin').textContent = modo === 'crear' ? 'Inventa un PIN de 4 números' : 'Tu PIN de 4 números';
  $('#t-enviar').textContent = modo === 'crear' ? 'Crear mi tarjeta' : 'Abrir mi tarjeta';
  $('#t-aviso').textContent = '';
});
$('#form-tarjeta').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const boton = $('#t-enviar'); boton.disabled = true; $('#t-aviso').textContent = '';
  try {
    const { token } = await api('POST', modo === 'crear' ? '/api/tarjeta' : '/api/tarjeta/abrir', { nombre: $('#t-nombre').value, telefono: $('#t-telefono').value, pin: $('#t-pin').value });
    $('#t-pin').value = ''; guardado('tarjeta', token); await verTarjeta();
  } catch (x) { $('#t-aviso').textContent = x.message; }
  boton.disabled = false;
});
$('#cerrar-tarjeta').addEventListener('click', () => { guardado('tarjeta', null); sinTarjeta(); });
verTarjeta();

// Mantiene horas y sellos al día mientras la página está a la vista.
const refrescar = () => { if (!document.hidden) { cargar(); if (vistos !== null) verTarjeta(); } };
setInterval(refrescar, 10000);
document.addEventListener('visibilitychange', refrescar);

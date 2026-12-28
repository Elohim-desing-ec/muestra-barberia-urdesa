import { $, esc, api, aDate, aFecha, fechaLarga, dibujarCarton } from './comun.js';

const cfg = await api('GET', '/api/config');
let tarjeta = null, vistaAgenda = '', vistaClientes = '';
$('[data-pista]').hidden = !cfg.demo;

// Ejecuta algo del panel; si la sesión venció, vuelve a pedir la clave.
async function hacer(caja, fn) {
  try { await fn(); } catch (x) {
    if (x.estado === 401) { $('#dentro').hidden = true; $('#entrar').hidden = false; $('#clave').focus(); return; }
    caja.textContent = x.message;
  }
}
const agenda = () => hacer($('#m-agenda'), async () => {
  const f = $('#fecha').value; if (!f) return;
  const { reservas } = await api('GET', `/api/panel/agenda?fecha=${f}`);
  if (f !== $('#fecha').value) return;
  const vista = f + JSON.stringify(reservas);
  if (vista === vistaAgenda) return;
  vistaAgenda = vista;
  $('#dia-texto').textContent = fechaLarga(f);
  const lista = cfg.barberos.map((b) => ({ ...b, citas: reservas.filter((r) => r.barbero === b.id) })).filter((b) => b.citas.length);
  $('#agenda').innerHTML = lista.length ? lista.map((b) => `<h3>${esc(b.nombre)}</h3>${b.citas.map((r) => `<div class="cita ${r.estado === 'pendiente' ? '' : 'cerrada'}"><b>${r.hora}</b><div><strong>${esc(r.nombre)}, ${esc(r.telefono)}</strong><span>${esc(r.servicio)}${r.estilo ? ` (${esc(r.estilo)})` : ''}, ${r.minutos} min, ${esc(cfg.moneda)}${r.precio}</span></div>
    <div class="botones">${r.estado === 'pendiente' ? `<button class="boton boton-negro" data-id="${r.id}" data-r="atendida">Atendido y sellar</button><button class="enlace" data-id="${r.id}" data-r="falto">No vino</button><button class="enlace" data-id="${r.id}" data-r="cancelar">Cancelar</button>` : `<span>${r.estado === 'atendida' ? 'Atendido' : 'No vino'}</span>`}</div></div>`).join('')}`).join('') : '<p>No hay reservas este día.</p>';
});
const clientes = () => hacer($('#m-clientes'), async () => {
  const { clientes: lista } = await api('GET', '/api/panel/clientes');
  const vista = JSON.stringify(lista);
  if (vista === vistaClientes) return;
  vistaClientes = vista;
  $('#clientes').innerHTML = lista.map((c) => `<li><button type="button" data-codigo="${esc(c.codigo)}"><span><strong>${esc(c.nombre)}</strong><span>${esc(c.telefono)}</span></span><b>${c.sellos} de ${cfg.tarjeta.sellos}</b></button></li>`).join('') || '<li>Aún no hay clientes con tarjeta.</li>';
});
function ficha(t, nuevos) {
  tarjeta = t; $('#ficha').hidden = false;
  dibujarCarton($('#carton'), t, cfg.nombre, nuevos);
  $('[data-t=canjear]').hidden = t.sellos.length < t.meta;
}
const buscar = (q) => hacer($('#m-tarjeta'), async () => {
  $('#ficha').hidden = true; tarjeta = null;
  ficha(await api('GET', `/api/panel/tarjeta?q=${encodeURIComponent(q)}`));
  $('#m-tarjeta').textContent = `Tarjeta ${tarjeta.codigo}`;
});

$('#entrar').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  try { await api('POST', '/api/panel/entrar', { clave: $('#clave').value }); $('#clave').value = ''; $('#aviso-clave').textContent = ''; iniciar(); }
  catch (x) { $('#aviso-clave').textContent = x.message; }
});
$('#buscar').addEventListener('submit', (ev) => { ev.preventDefault(); if ($('#q').value.trim()) buscar($('#q').value); });
$('#ficha').addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-t]'); if (!b || !tarjeta) return;
  b.disabled = true;
  hacer($('#m-tarjeta'), async () => {
    const antes = tarjeta.sellos.length;
    const r = await api('POST', '/api/panel/tarjeta', { codigo: tarjeta.codigo, accion: b.dataset.t });
    ficha(r.tarjeta, b.dataset.t === 'sellar' ? antes : Infinity); $('#m-tarjeta').textContent = r.mensaje; clientes();
  }).finally(() => { b.disabled = false; });
});
$('#abrir-alta').addEventListener('click', () => {
  const f = $('#alta'); f.hidden = !f.hidden;
  $('#abrir-alta').setAttribute('aria-expanded', !f.hidden);
  if (!f.hidden) $('#a-nombre').focus();
});
$('#alta').addEventListener('submit', (ev) => {
  ev.preventDefault();
  const m = $('#m-clientes'); m.textContent = '';
  hacer(m, async () => {
    const r = await api('POST', '/api/panel/clientes', { nombre: $('#a-nombre').value, telefono: $('#a-telefono').value, pin: $('#a-pin').value });
    ev.target.reset(); ev.target.hidden = true; $('#abrir-alta').setAttribute('aria-expanded', false);
    m.textContent = r.mensaje; await clientes();
  });
});
$('#clientes').addEventListener('click', async (ev) => {
  const b = ev.target.closest('[data-codigo]'); if (!b) return;
  $('#q').value = b.dataset.codigo; await buscar(b.dataset.codigo); $('#buscar').scrollIntoView({ block: 'center' });
});
$('#agenda').addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-r]'); if (!b) return;
  if (b.dataset.r === 'cancelar' && !b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = 'Sí, cancelar'; return; }
  b.disabled = true;
  hacer($('#m-agenda'), async () => {
    const r = await api('POST', '/api/panel/reserva', { id: Number(b.dataset.id), accion: b.dataset.r });
    $('#m-agenda').textContent = r.mensaje; await agenda(); clientes();
  }).finally(() => { b.disabled = false; });
});
$('#fecha').addEventListener('change', () => { $('#m-agenda').textContent = ''; agenda(); });
document.querySelectorAll('[data-mover]').forEach((b) => b.addEventListener('click', () => {
  const d = aDate($('#fecha').value || aFecha(new Date())); d.setDate(d.getDate() + Number(b.dataset.mover));
  $('#fecha').value = aFecha(d); $('#m-agenda').textContent = ''; agenda();
}));

async function iniciar() {
  let r;
  try { r = await api('GET', '/api/panel/agenda'); } catch { $('#entrar').hidden = false; $('#clave').focus(); return; }
  $('#entrar').hidden = true; $('#dentro').hidden = false;
  $('#fecha').value = r.fecha; agenda(); clientes();
  const codigo = new URLSearchParams(location.search).get('tarjeta');
  if (codigo) { $('#q').value = codigo; buscar(codigo); }
}
iniciar();
// Las reservas y los clientes nuevos aparecen solos.
setInterval(() => { if (!document.hidden && !$('#dentro').hidden) { agenda(); clientes(); } }, 10000);

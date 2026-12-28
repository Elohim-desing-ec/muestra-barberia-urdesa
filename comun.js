export const $ = (s, r = document) => r.querySelector(s);
export const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// En la demostración publicada no hay servidor: responde el propio navegador.
const simulada = 'demo' in document.documentElement.dataset ? await import('./demo-api.js') : null;
export async function api(metodo, ruta, cuerpo, headers = {}) {
  if (simulada) return simulada.api(metodo, ruta, cuerpo, headers);
  let r;
  try {
    r = await fetch(ruta, { method: metodo, headers: { 'Content-Type': 'application/json', ...headers }, body: cuerpo && JSON.stringify(cuerpo) });
  } catch { throw Object.assign(new Error('No hay conexión con la barbería. Revisa tu internet.'), { estado: 0 }); }
  const datos = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(datos.error || 'Algo falló. Vuelve a intentarlo.'), { estado: r.status });
  return datos;
}
export const aDate = (f) => { const [a, m, d] = f.split('-').map(Number); return new Date(a, m - 1, d); };
export const aFecha = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const aMin = (h) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
export const aHora = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const fechaLarga = (f) => aDate(f).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });

// Hexágono de luz: el mismo de las lámparas del local.
export const HEX = '<svg viewBox="0 0 100 115.5" aria-hidden="true"><path d="M50 3 97 30.2v55.1L50 112.5 3 85.3V30.2z"/></svg>';
export function dibujarCarton(caja, t, marca, nuevosDesde = Infinity) {
  const llenos = Math.min(t.sellos.length, t.meta);
  caja.innerHTML = `<div class="carton-cabeza"><img src="img/logo.webp" width="771" height="763" alt="${esc(marca)}"><span>${esc(t.nombre)}</span></div>
    <ol class="sellos" aria-label="${llenos} de ${t.meta} sellos">${Array.from({ length: t.meta }, (_, i) => {
      const ultimo = i === t.meta - 1;
      return `<li class="${i < llenos ? 'puesto' : ''}${i < llenos && i >= nuevosDesde ? ' nuevo' : ''}${ultimo ? ' premio' : ''}">${HEX}${i < llenos ? '<img src="img/cabeza.webp" alt="">' : `<span>${ultimo ? 'Gratis' : i + 1}</span>`}</li>`;
    }).join('')}</ol>
    <div class="carton-pie"><span>${esc(t.premio)} al completar ${t.meta} sellos</span></div>`;
}

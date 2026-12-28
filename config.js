// ─────────────────────────────────────────────────────────────
//  DATOS DE CHAMOS BARBER: cambia aquí nombres, precios y horarios.
//  Guarda el archivo y vuelve a abrir la web para ver los cambios.
// ─────────────────────────────────────────────────────────────
export default {
  // true  = demostración: datos de ejemplo que se crean de nuevo cada vez que enciendes la web.
  // false = uso real: empieza vacía y guarda las reservas de verdad.
  demo: true,

  nombre: 'Chamos Barber',
  moneda: '$',

  // Tomado de su ficha de Google Maps y su Instagram (diciembre de 2026)
  direccion: 'Av. Víctor Emilio Estrada 1118, entre Laureles y Jiguas. Urdesa, Guayaquil',
  telefonos: ['095 892 8929', '(04) 504 5850'],
  mapa: 'https://maps.app.goo.gl/8FbprMeuN7sF64Nw8',
  instagram: 'https://www.instagram.com/chamos_barber',

  // A este número llegan las reservas. Mientras sea demostración llega al tuyo.
  // Cuando ellos acepten, cámbialo por el suyo: 593958928929
  whatsapp: '593969897356',

  // Horario por día (0 = domingo … 6 = sábado). null = cerrado.
  horario: {
    0: ['12:00', '17:00'],
    1: ['09:00', '19:00'],
    2: ['09:00', '19:00'],
    3: ['09:00', '19:00'],
    4: ['09:00', '19:00'],
    5: ['09:00', '19:00'],
    6: ['09:00', '19:00'],
  },
  diasCerrados: [],          // feriados, ej: ['2027-01-01']
  diasMaximos: 60,           // con cuánta anticipación se puede reservar
  reservasPorTelefono: 3,    // máximo de reservas pendientes por persona

  // PRECIOS Y TIEMPOS DE EJEMPLO: falta que la barbería dé los suyos.
  // minutos: siempre múltiplos de 30
  servicios: [
    { id: 'corte', nombre: 'Corte de cabello', detalle: 'A máquina o a tijera, con asesoría para tu rostro', precio: 12, minutos: 30, estilo: true },
    { id: 'barba', nombre: 'Barba con vapor', detalle: 'Diseño y perfilado', precio: 8, minutos: 30, estilo: false },
    { id: 'corte-barba', nombre: 'Corte y barba', detalle: 'Los dos en una sola visita', precio: 18, minutos: 60, estilo: true },
    { id: 'rizos', nombre: 'Rizos permanentes', detalle: 'Volumen, textura y movimiento para cabello liso', precio: 45, minutos: 120, estilo: false },
    { id: 'manos', nombre: 'Uñas de manos y pies', detalle: 'Limpieza y cuidado', precio: 15, minutos: 60, estilo: false },
  ],

  // Fotos de trabajos publicados en su Instagram. La imagen es img/<id>.jpg
  cortes: [
    { id: 'mullet', nombre: 'Mullet moderno', detalle: 'Degradado limpio a los lados, textura y largo atrás.' },
    { id: 'taper', nombre: 'Taper fade', detalle: 'Volumen y movimiento natural arriba, nuca y patillas degradadas.' },
    { id: 'atras', nombre: 'Peinado hacia atrás', detalle: 'Sin degradado. La forma la pone la tijera.' },
    { id: 'tijera', nombre: 'Corte a tijera', detalle: 'Capas con peso y flequillo. Siempre una buena decisión.' },
    { id: 'rizos', nombre: 'Rizos con taper', detalle: 'Rizo definido arriba y contorno limpio.' },
  ],

  // Son 6 profesionales. Cambia "Barbero 1" por su nombre y, si quieres, agrega foto: 'archivo.jpg' (dentro de public/img)
  barberos: [1, 2, 3, 4, 5, 6].map((n) => ({ id: `silla-${n}`, nombre: `Barbero ${n}`, detalle: `Silla ${n}`, numero: n })),

  tarjeta: { sellos: 10, premio: 'Un corte gratis' },
};

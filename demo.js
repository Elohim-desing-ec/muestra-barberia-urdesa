// Clientes y reservas inventados para enseñar la web. Lo usan el servidor (demo: true)
// y la demostración publicada en internet, que funciona dentro del navegador.
// Los teléfonos 555-01xx están reservados para ejemplos: no son de nadie.
const NOMBRES = ['Bruno Salas', 'Iván Torres', 'Marcos Peña', 'Gael Rivas', 'Tomás Luna', 'Joel Campos', 'Hugo Reyes', 'Nicolás Vega', 'Emilio Cruz', 'Adrián Soto', 'Fabián Mora', 'Leandro Paz', 'César Ibarra', 'Rubén Lara', 'Damián Ríos', 'Óscar Medina', 'Julián Prado', 'Axel Fuentes', 'Martín Duarte', 'Pablo Nieto'];
export const CLAVE_DEMO = 'DEMO2026';
export const PIN_DEMO = '1234';

export function generarDemo({ config, dias, turnoDe, hoy, min, paso }) {
  let semilla = 7, cliente = 0;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const uno = (l) => l[Math.floor(azar() * l.length)];
  const persona = (i) => ({ nombre: NOMBRES[i], telefono: `55501${String(i).padStart(2, '0')}` });
  const reservas = [];
  dias.forEach((fecha, n) => {
    const turno = turnoDe(fecha);
    if (!turno) return;
    const lleno = Math.max(0.08, 0.62 - n * 0.05);
    for (const b of config.barberos) {
      for (let m = turno[0]; m < turno[1];) {
        const s = uno(config.servicios);
        if (azar() > lleno || m + s.minutos > turno[1]) { m += paso; continue; }
        const estado = fecha === hoy && m + s.minutos <= min ? 'atendida' : 'pendiente';
        reservas.push({ ...persona(cliente++ % NOMBRES.length), servicio: s.id, estilo: s.estilo ? uno(config.cortes).id : null, barbero: b.id, fecha, inicio: m, minutos: s.minutos, precio: s.precio, estado });
        m += s.minutos;
      }
    }
  });
  return { reservas, tarjetas: [7, 10, 3, 9, 5, 1].map((sellos, i) => ({ ...persona(i), sellos })) };
}

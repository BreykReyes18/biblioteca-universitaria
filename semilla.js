// Datos de prueba ficticios. Títulos, autores, ISBN y personas son inventados.
// crearSemilla(hoy) devuelve una lista de [ruta, documento] con fechas relativas a "hoy" (AAAA-MM-DD).
function crearSemilla(hoy) {
  const dia = n => {
    const [a, m, d] = hoy.split('-').map(Number);
    return new Date(Date.UTC(a, m - 1, d + n)).toISOString().slice(0, 10);
  };
  const p4 = n => String(n).padStart(4, '0');
  const out = [];

  const materias = ['Matemática', 'Programación', 'Física', 'Historia', 'Administración', 'Contabilidad', 'Derecho',
    'Anatomía', 'Agronomía', 'Estadística', 'Química', 'Literatura', 'Ingeniería Civil', 'Biología Marina'];
  const mid = {};
  materias.forEach((n, i) => { mid[n] = 'MAT-' + String(i + 1).padStart(2, '0'); out.push(['materias/' + mid[n], { nombre: n, color: i % 8 }]); });
  const categorias = ['Texto académico', 'Novela', 'Referencia', 'Tesis', 'Revista'];
  const cid = {};
  categorias.forEach((n, i) => { cid[n] = 'CAT-' + String(i + 1).padStart(2, '0'); out.push(['categorias/' + cid[n], { nombre: n }]); });

  const servicios = ['Lectura de material bibliográfico en físico', 'Lectura de material bibliográfico electrónico de la biblioteca', 'Consulta de material bibliográfico de repositorio institucional', 'Consulta de material bibliográfico en bases de datos', 'Préstamo a domicilio', 'Préstamos de laptops (Equipo pc)', 'Entrega de solvencia', 'Creación de usuarios para acceder a bases de datos con suscripción', 'Capacitación a usuarios', 'Conferencia/taller o equivalente'];
  servicios.forEach((n, i) => out.push(['servicios/SER-' + String(i + 1).padStart(2, '0'), { nombre: n, orden: i + 1, modo: i === 0 ? 'sala' : i === 4 ? 'casa' : '' }]));
  const carreras = ['Administración de Empresas', 'Administración de Empresas con énfasis en Entidades Financieras', 'Administración de Empresas con énfasis en Comercio Internacional', 'Administración Turística y Hotelera', 'Arquitectura', 'Ciencias de la Comunicación', 'Contabilidad Pública y Auditoría', 'Derecho', 'Diseño de Modas', 'Diseño Gráfico', 'Ingeniería en Sistemas', 'Lengua Inglesa con énfasis en Educación', 'Mercadeo y Publicidad', 'Psicología', 'Relaciones Internacionales'];
  carreras.forEach((n, i) => out.push(['carreras/CAR-' + String(i + 1).padStart(2, '0'), { nombre: n }]));

  out.push(['config/reglas', { Estudiante: { dias: 7, max: 3, renov: 1 }, Docente: { dias: 15, max: 5, renov: 2 } }]);
  out.push(['config/general', { nombre: 'Biblioteca Universitaria' }]);

  // título, autor, editorial, año, materia, categoría, estante, nivel, stock, mínimo
  const T = 'Texto académico';
  const L = [
    ['Cálculo diferencial para ingeniería', 'Ramiro Altamirano Díaz', 'Editorial Xolotlán', 2019, 'Matemática', T, 'A1', 1, 8, 2],
    ['Álgebra lineal con aplicaciones', 'Marbely Centeno Ruiz', 'Editorial Xolotlán', 2021, 'Matemática', T, 'A1', 2, 6, 2],
    ['Ecuaciones diferenciales paso a paso', 'Orlando Zeledón Mairena', 'Ediciones Momotombo', 2018, 'Matemática', T, 'A1', 3, 4, 1],
    ['Fundamentos de programación en Python', 'Karla Montiel Bravo', 'Ediciones Momotombo', 2023, 'Programación', T, 'B2', 1, 7, 2],
    ['Estructuras de datos ilustradas', 'Néstor Gaitán Lacayo', 'Ediciones Momotombo', 2022, 'Programación', T, 'B2', 1, 3, 1],
    ['Bases de datos relacionales', 'Karla Montiel Bravo', 'Editorial Cocibolca', 2020, 'Programación', T, 'B2', 2, 5, 2],
    ['Sistema web de control académico', 'Joel Urbina Salgado', 'Tesis de grado', 2024, 'Programación', 'Tesis', 'T1', 1, 1, 1],
    ['Física general: mecánica y calor', 'Leonel Obando Pineda', 'Editorial Xolotlán', 2017, 'Física', T, 'A2', 1, 6, 2],
    ['Electricidad y magnetismo', 'Leonel Obando Pineda', 'Editorial Xolotlán', 2019, 'Física', T, 'A2', 2, 4, 1],
    ['Historia de Nicaragua: siglos XIX y XX', 'Teresa Baltodano Mora', 'Editorial Cocibolca', 2016, 'Historia', T, 'C1', 1, 5, 2],
    ['Rutas del café en el norte', 'Julio Rivera Blandón', 'Editorial Cocibolca', 2014, 'Historia', 'Referencia', 'C1', 2, 2, 1],
    ['Principios de administración', 'Sandra Lacayo Téllez', 'Ediciones Momotombo', 2020, 'Administración', T, 'D1', 1, 6, 2],
    ['Gestión del talento humano', 'Sandra Lacayo Téllez', 'Ediciones Momotombo', 2022, 'Administración', T, 'D1', 1, 4, 1],
    ['Emprender en Centroamérica', 'Mauricio Icaza Solís', 'Revista Istmo', 2025, 'Administración', 'Revista', 'R1', 1, 3, 1],
    ['Contabilidad de costos', 'Gloria Espinoza Rugama', 'Editorial Xolotlán', 2021, 'Contabilidad', T, 'D2', 1, 5, 2],
    ['Auditoría financiera básica', 'Gloria Espinoza Rugama', 'Editorial Xolotlán', 2018, 'Contabilidad', T, 'D2', 2, 3, 1],
    ['Introducción al derecho nicaragüense', 'Álvaro Cuadra Morales', 'Editorial Cocibolca', 2019, 'Derecho', T, 'E1', 1, 4, 1],
    ['Derecho laboral comentado', 'Álvaro Cuadra Morales', 'Editorial Cocibolca', 2023, 'Derecho', 'Referencia', 'E1', 2, 2, 1],
    ['Atlas de anatomía humana', 'Xiomara Duarte Lanzas', 'Salud Editores', 2021, 'Anatomía', 'Referencia', 'F1', 1, 2, 1],
    ['Anatomía para enfermería', 'Xiomara Duarte Lanzas', 'Salud Editores', 2020, 'Anatomía', T, 'F1', 2, 5, 2],
    ['Suelos y cultivos del trópico seco', 'Benito Aráuz Moncada', 'Editorial Agraria', 2017, 'Agronomía', T, 'G1', 1, 4, 1],
    ['Manejo integrado de plagas', 'Benito Aráuz Moncada', 'Editorial Agraria', 2022, 'Agronomía', T, 'G1', 2, 3, 1],
    ['Estadística para la investigación', 'Ivania Chavarría Paz', 'Editorial Xolotlán', 2020, 'Estadística', T, 'A3', 1, 6, 2],
    ['Química general aplicada', 'Harold Sequeira Tijerino', 'Ediciones Momotombo', 2018, 'Química', T, 'A4', 1, 5, 2],
    ['Prácticas de laboratorio químico', 'Harold Sequeira Tijerino', 'Ediciones Momotombo', 2019, 'Química', 'Referencia', 'A4', 2, 3, 1],
    ['La casa frente al volcán', 'Amparo Sandino Leiva', 'Letras del Sur', 2015, 'Literatura', 'Novela', 'H1', 1, 3, 1],
    ['Cartas desde Solentiname', 'Ernesto Páiz Rocha', 'Letras del Sur', 2012, 'Literatura', 'Novela', 'H1', 1, 2, 1],
    ['Diseño sismorresistente de viviendas', 'Fátima Largaespada Gómez', 'Editorial Xolotlán', 2022, 'Ingeniería Civil', T, 'B1', 1, 4, 1],
    ['Topografía para obras viales', 'Róger Matus Flores', 'Editorial Xolotlán', 2016, 'Ingeniería Civil', T, 'B1', 2, 3, 1],
    ['Arrecifes del Caribe nicaragüense', 'Denise Hodgson Brown', 'Editorial Cocibolca', 2021, 'Biología Marina', 'Referencia', 'G2', 1, 2, 1]
  ];
  const libros = {}, movs = {};
  L.forEach((r, i) => {
    const id = 'LIB-' + p4(i + 1);
    const base = '97899999' + p4(i + 1);
    const s = [...base].reduce((t, c, k) => t + c * (k % 2 ? 3 : 1), 0);
    libros[id] = { isbn: '978-99999-' + base.slice(8, 9) + '-' + base.slice(9) + '-' + (10 - s % 10) % 10, titulo: r[0], autor: r[1], editorial: r[2], anio: r[3], materia: mid[r[4]], categoria: cid[r[5]], estante: r[6], nivel: r[7], stock: r[8], min: r[9], prest: 0, dan: 0, perd: 0, veces: 0, demo: true };
    movs[id] = [{ f: dia(-190), tipo: 'Entrada', n: r[8], motivo: 'Inventario inicial', por: null }];
  });

  // código, nombres, apellidos, carrera, estado
  const E = [
    ['EST-2024-0001', 'María Fernanda', 'López Aguirre', 'Ingeniería en Sistemas', 'Activo'],
    ['EST-2024-0002', 'Carlos Andrés', 'Mendoza Téllez', 'Arquitectura', 'Activo'],
    ['EST-2024-0003', 'Scarleth', 'Orozco Vallecillo', 'Psicología', 'Activo'],
    ['EST-2025-0001', 'Denis Josué', 'Palacios Rizo', 'Administración de Empresas', 'Activo'],
    ['EST-2025-0002', 'Ana Gabriela', 'Tinoco Membreño', 'Contabilidad Pública y Auditoría', 'Activo'],
    ['EST-2025-0003', 'Wilber', 'Castillo Guido', 'Mercadeo y Publicidad', 'Activo'],
    ['EST-2025-0004', 'Heyling', 'Soza Picado', 'Derecho', 'Activo'],
    ['EST-2026-0001', 'Kevin Antonio', 'Narváez Lira', 'Ingeniería en Sistemas', 'Activo'],
    ['EST-2026-0002', 'Tatiana', 'Bermúdez Acuña', 'Relaciones Internacionales', 'Activo'],
    ['EST-2026-0003', 'Shanelle', 'Downs Taylor', 'Administración Turística y Hotelera', 'Activo'],
    ['EST-2026-0004', 'Eliezer', 'Granados Peña', 'Diseño Gráfico', 'Suspendido'],
    ['EST-2026-0005', 'Luz Marina', 'Hernández Cano', 'Lengua Inglesa con énfasis en Educación', 'Pendiente'],
    ['DOC-0001', 'Rosa Argentina', 'Vílchez Morazán', 'Ingeniería en Sistemas', 'Activo'],
    ['DOC-0002', 'Freddy', 'Cárdenas Ubeda', 'Ingeniería en Sistemas', 'Activo'],
    ['DOC-0003', 'Martha Lorena', 'Salinas Cruz', 'Ciencias de la Comunicación', 'Activo'],
    ['DOC-0004', 'Henry', 'Balladares Ríos', 'Psicología', 'Activo'],
    ['DOC-0005', 'Auxiliadora', 'Reyes Toruño', 'Diseño de Modas', 'Activo']
  ];
  const edades = [22, 23, 24, 21, 20, 22, 21, 19, 18, 20, 23, 19, 45, 38, 51, 42, 36], fem = new Set([0, 2, 4, 6, 8, 9, 11, 12, 14, 16]);
  E.forEach((r, i) => {
    out.push(['lectores/' + r[0], { codigo: r[0], nombres: r[1], apellidos: r[2], tipo: r[0][0] === 'D' ? 'Docente' : 'Estudiante', carrera: r[3], edad: edades[i], sexo: fem.has(i) ? 'Femenino' : 'Masculino', correo: r[0].toLowerCase() + '@correo.example', telefono: '5555-' + p4(100 + i), estado: r[4], alta: r[4] === 'Pendiente' ? dia(-1) : dia(-185 + i), cuenta: false, demo: true }]);
    out.push(['codigos/' + r[0], { demo: true }]);
  });

  // lector, libro, día de entrega, estado, día de devolución, condición. Ordenados por fecha.
  const P = [
    ['EST-2024-0001', 4, -160, 'D', -154, 'Bueno'],
    ['DOC-0001', 1, -148, 'D', -136, 'Bueno'],
    ['EST-2024-0002', 28, -121, 'D', -115, 'Bueno'],
    ['EST-2024-0003', 19, -96, 'D', -88, 'Dañado'],
    ['EST-2025-0001', 12, -90, 'D', -84, 'Bueno'],
    ['EST-2026-0001', 4, -63, 'D', -57, 'Bueno'],
    ['EST-2025-0002', 15, -58, 'D', -52, 'Bueno'],
    ['EST-2024-0001', 1, -34, 'D', -28, 'Bueno'],
    ['DOC-0003', 10, -30, 'D', -17, 'Bueno'],
    ['DOC-0004', 19, -19, 'P'],
    ['EST-2025-0003', 21, -12, 'P'],
    ['EST-2025-0004', 17, -9, 'P'],
    ['DOC-0001', 23, -13, 'P'],
    ['EST-2025-0001', 4, -6, 'P'],
    ['EST-2024-0002', 1, -5, 'P'],
    ['DOC-0002', 4, -6, 'P'],
    ['EST-2024-0001', 7, -3, 'P'],
    ['EST-2024-0001', 1, -3, 'P'],
    ['EST-2024-0001', 4, -2, 'P'],
    ['DOC-0003', 27, -1, 'P'],
    ['EST-2026-0001', 5, -1, 'S'],
    ['EST-2026-0002', 20, 0, 'S']
  ].sort((a, b) => a[2] - b[2]);
  const cont = {};
  const reloj = (i, d) => (d ? String(8 + i * 5 % 9) : '7').padStart(2, '0') + ':' + String((i * 13 + 6) % 60).padStart(2, '0');
  P.forEach(([lector, nl, d, e, dv, cond], i) => {
    const y = dia(d).slice(0, 4), libro = 'LIB-' + p4(nl), b = libros[libro];
    cont['o' + y] = (cont['o' + y] || 0) + 1;
    const orden = 'ORD-' + y + '-' + p4(cont['o' + y]);
    const doc = { orden, lector, libro, estado: { D: 'Devuelto', P: 'Prestado', S: 'Solicitado' }[e], pedido: dia(d), pedidoH: reloj(i, d), renov: 0, servicio: 'SER-05', por: null, demo: true };
    if (e !== 'S') {
      doc.entrega = dia(d); doc.entregaH = reloj(i, d); doc.limite = dia(d + (lector[0] === 'D' ? 15 : 7)); b.veces++;
      movs[libro].push({ f: dia(d), h: reloj(i, d), tipo: 'Préstamo', n: 1, motivo: orden, por: null });
      if (e === 'P') b.prest++;
    }
    if (e === 'D') {
      doc.devuelto = dia(dv); doc.devueltoH = reloj(i + 4, dv); doc.condicion = cond;
      movs[libro].push({ f: dia(dv), h: reloj(i + 4, dv), tipo: 'Devolución', n: 1, motivo: orden + ' · ' + cond.toLowerCase(), por: null });
      if (cond === 'Dañado') b.dan++;
    }
    out.push(['prestamos/' + orden, doc]);
  });
  const extra = [[24, 'Pérdida', 1, -70, 'Ejemplar extraviado en sala', 'perd'], [9, 'Daño', 1, -44, 'Hojas sueltas', 'dan'], [13, 'Entrada', 2, -40, 'Donación', 'stock']];
  extra.forEach(([n, tipo, c, d, motivo, k]) => { const id = 'LIB-' + p4(n); libros[id][k] += c; movs[id].push({ f: dia(d), tipo, n: c, motivo, por: null }); });

  for (const id in libros) {
    out.push(['libros/' + id, libros[id]]);
    out.push(['movimientos/' + id, { items: movs[id].sort((a, b) => a.f < b.f ? -1 : a.f > b.f ? 1 : 0), demo: true }]);
  }
  // Registros de servicios: día, hora, persona, tipo, sexo, edad, carrera, servicio, libro
  const G = [
    ['Paola Andino Mejía', 'F', 19], ['Rigoberto Lanuza Cruz', 'M', 22], ['Ingrid Zamora Pérez', 'F', 21], ['Bayardo Ñurinda Sáenz', 'M', 24], ['Celeste Aburto Roa', 'F', 20], ['Marlon Escoto Vega', 'M', 23],
    ['Yahoska Pineda Ruiz', 'F', 18], ['Dayana Mercado Solís', 'F', 25], ['Osman Real Torrez', 'M', 20], ['Fabiola Chamorro Gil', 'F', 22]
  ], doc = [['Néstor Bonilla Paz', 'M', 47], ['Lucía Arróliga Mena', 'F', 39]];
  const orden = [0, 2, 9, 0, 3, 5, 4, 1, 0, 6, 9, 8, 2, 0, 5, 3, 7, 0, 9, 4, 1, 0, 6, 5, 2, 8, 0, 3], dias = {};
  orden.forEach((sv, i) => {
    const prof = i % 7 === 5, g = prof ? doc[i % 2] : G[i * 3 % 10], d = dia(-Math.floor((orden.length - 1 - i) * .75));
    (dias[d] ||= []).push({ id: 'demo' + i, f: d, h: String(d === hoy ? 7 : 8 + i * 5 % 9).padStart(2, '0') + ':' + String(i * 17 % 60).padStart(2, '0'), nombre: g[0], tipo: prof ? 'Docente' : 'Estudiante', carnet: prof ? 'N/A' : 'EST-' + (2023 + i * 3 % 10 % 4) + '-' + p4(200 + i * 3 % 10), edad: g[2], sexo: g[1] === 'F' ? 'Femenino' : 'Masculino', servicio: 'SER-' + String(sv + 1).padStart(2, '0'), titulo: sv === 0 || sv === 4 ? L[i * 5 % 30][0] : '', carrera: carreras[prof ? i % 2 ? 7 : 10 : i * 3 % 10], por: null, demo: true });
  });
  for (const d in dias) out.push(['atenciones/' + d, { items: dias[d] }]);
  out.push(['contadores/ops', cont]);
  return out;
}
if (typeof module !== 'undefined') module.exports = crearSemilla;

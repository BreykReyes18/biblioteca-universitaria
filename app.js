{
'use strict';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const p2 = n => String(n).padStart(2, '0'), p4 = n => String(n).padStart(4, '0');
const hoy = () => { const d = new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
const utc = s => { const [a, m, d] = String(s).split('-').map(Number); return Date.UTC(a, m - 1, d); };
const mas = (s, n) => new Date(utc(s) + n * 864e5).toISOString().slice(0, 10);
const dif = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const fch = s => /^\d{4}-\d\d-\d\d$/.test(s || '') ? +s.slice(8) + ' ' + MES[s.slice(5, 7) - 1] + ' ' + s.slice(0, 4) : '';
const hora = () => { const d = new Date(); return p2(d.getHours()) + ':' + p2(d.getMinutes()); };
const hr = h => /^\d\d:\d\d$/.test(h || '') ? (+h.slice(0, 2) % 12 || 12) + h.slice(2) + (h < '12' ? ' a. m.' : ' p. m.') : '';
const fh = (f, h) => fch(f) + (hr(h) ? ', ' + hr(h) : '');
const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const plural = (n, a, b) => n + ' ' + (n === 1 ? a : b);
const tx = (v, n = 120) => String(v ?? '').trim().slice(0, n);

// Datos en memoria, alimentados por las suscripciones a la base de datos
const D = { libros: {}, materias: {}, categorias: {}, codigos: {}, config: {}, lectores: {}, registros: {}, prestamos: {}, movimientos: {}, solicitudes: {}, personal: {}, servicios: {}, carreras: {}, atenciones: {}, usos: {}, uso: {}, mio: {}, reg: null, mis: [], sol: {} };
let S = { v: '', lector: false, cat: { q: '', mat: '', categ: '', disp: '', ord: 'titulo' }, pre: { tab: 'activos', q: '', n: 60 }, mos: { cod: '', q: '', libro: '', ser: '', edad: '', sexo: '', para: '' }, usu: { q: '', est: '' }, inv: { q: '', f: '' }, ser: { q: '', s: '', n: 60 }, rep: { tipo: 'vencidos', a: '', b: '' } };
let db, user, descargas, yo = { id: null, name: '' }, admin = false, staff = false, listo = false, modalAct = null, nombres = {};
const esStaff = () => staff && !S.lector, esAdmin = () => admin && !S.lector;

const REG = { Estudiante: { dias: 7, max: 3, renov: 1 }, Docente: { dias: 15, max: 5, renov: 2 } };
const regla = t => ({ ...REG[t] || REG.Estudiante, ...(D.config.reglas || {})[t] });
const disp = b => b.stock - b.prest - b.dan - b.perd;
const estB = b => disp(b) <= 0 ? ['mal', 'Agotado'] : disp(b) <= b.min ? ['am', 'Pocas unidades'] : ['ok', 'Disponible'];
const est = p => p.estado === 'Prestado' && p.limite < hoy() ? 'Vencido' : p.estado;
const nomL = l => l ? l.nombres + ' ' + l.apellidos : 'Lector eliminado';
const titB = id => D.libros[id]?.titulo || id;
const nomM = id => D.materias[id]?.nombre || 'Sin materia', nomC = id => D.categorias[id]?.nombre || 'Sin categoría';
const col = b => 'c' + ((D.materias[b.materia]?.color ?? 0) % 8);
const ini = t => norm(t).toUpperCase().split(/[^A-Z0-9]+/).filter(w => w.length > 3).slice(0, 2).map(w => w[0]).join('') || norm(t).toUpperCase().slice(0, 2);
const tag = (c, t) => `<span class="tag ${c}">${esc(t)}</span>`;
const tagE = e => tag({ Activo: 'ok', Pendiente: 'am', Suspendido: 'mal', Prestado: 'ok', Vencido: 'mal', Solicitado: 'am', Rechazado: 'mal' }[e] || '', e);
const port = (b, m = '') => `<div class="port ${m} ${col(b)}" aria-hidden="true"><b>${esc(ini(b.titulo))}</b><span>${esc(b.titulo)}</span></div>`;
const vacio = (t, s, b = '') => `<div class="vacio"><b>${t}</b><span>${s}</span>${b}</div>`;
function plazo(p) {
  if (p.estado !== 'Prestado') return '';
  const d = dif(hoy(), p.limite);
  return d < 0 ? tag('mal', plural(-d, 'día', 'días') + ' de atraso') : d === 0 ? tag('am', 'Vence hoy') : tag(d <= 2 ? 'am' : 'ok', plural(d, 'día', 'días') + (d === 1 ? ' restante' : ' restantes'));
}
const arr = o => Object.entries(o).map(([id, d]) => ({ id, ...d }));
const loans = () => arr(D.prestamos);
const deL = k => loans().filter(p => p.lector === k);

// Avisos
function toast(t, c = 'ok') {
  const e = document.createElement('div'), T = $('#toast'); e.className = c; e.textContent = t; T.append(e);
  try { T.hidePopover(); } catch { } try { T.showPopover(); } catch { }
  setTimeout(() => { e.remove(); if (!T.children.length) try { T.hidePopover(); } catch { } }, c === 'mal' ? 6500 : 3800);
}
class Aviso extends Error { }
const falla = m => { throw new Aviso(m); };
function error(e) {
  if (e instanceof Aviso) return toast(e.message, 'mal');
  console.error(e);
  toast({ invalid_argument: 'Tu acceso no permite este cambio. Pide a la biblioteca que te comparta la página como Colaborador (lectores) o Editor (personal).', quota_exceeded: 'La base de datos está llena. Elimina registros que ya no uses.', declined: 'Descarga cancelada.' }[e?.code] || 'No se pudo completar. Revisa la conexión e inténtalo de nuevo.', 'mal');
}
const espera = ms => new Promise(r => setTimeout(r, ms));
async function w(f) {
  for (let i = 0; ; i++) try { return await f(); } catch (e) { if (i > 5 || !['resource_exhausted', 'unavailable'].includes(e?.code)) throw e; await espera(500 * 2 ** i + Math.random() * 300); }
}
const pon = (r, d) => w(() => db.doc(r).set(d)), cambia = (r, d) => w(() => db.doc(r).update(d)), quita = r => w(() => db.doc(r).delete());
const lee = async r => { const s = await w(() => db.doc(r).get()); return s.exists ? s.data() : null; };
const busca = async (c, k, v) => Object.fromEntries((await w(() => db.collection(c).where(k, '==', v).limit(1000).get())).docs.map(d => [d.id, d.data()]));

// Las operaciones de stock y numeración se hacen de una en una, también entre varios bibliotecarios
const yoTab = 't' + Math.random().toString(36).slice(2);
let cola = Promise.resolve();
function turno(f) {
  const r = cola.then(async () => {
    const ref = db.doc('contadores/ops');
    for (let i = 0; ; i++) {
      const a = await w(() => ref.acquire({ holder: yoTab, ttlMs: 15000 }));
      if (a.acquired) break;
      if (i > 20) falla('Otra persona está registrando un movimiento. Inténtalo en unos segundos.');
      await espera(900);
    }
    try { return await f(); } finally { await ref.acquire({ holder: yoTab, ttlMs: 1000 }).catch(() => { }); }
  });
  cola = r.catch(() => { }); return r;
}
async function numOrden() {
  const y = hoy().slice(0, 4), k = 'o' + y, c = await lee('contadores/ops');
  let n = +(c?.[k] || 0) + 1;
  while (await lee('prestamos/ORD-' + y + '-' + p4(n))) n++;
  await (c ? cambia : pon)('contadores/ops', { [k]: n });
  return 'ORD-' + y + '-' + p4(n);
}
async function anota(libro, m) {
  const a = await lee('movimientos/' + libro);
  await pon('movimientos/' + libro, { ...a, items: [...a?.items || [], { f: hoy(), h: hora(), por: yo.id, ...m }].slice(-300) });
}
async function recuenta(libro, p, extra = {}) {
  const t = await busca('prestamos', 'libro', libro); if (p) t[p.orden] = p;
  const a = Object.values(t);
  await cambia('libros/' + libro, { prest: a.filter(x => x.estado === 'Prestado').length, veces: a.filter(x => x.entrega).length, ...extra });
}
// Copia privada que ve cada lector con cuenta
async function espejo(k, p) {
  if (!D.lectores[k]?.cuenta) return;
  const t = await busca('prestamos', 'lector', k); if (p) t[p.orden] = p;
  await pon('mis/' + k, { ordenes: Object.values(t).sort((a, b) => a.orden < b.orden ? 1 : -1).slice(0, 200).map(x => ({ orden: x.orden, libro: x.libro, titulo: titB(x.libro), servicio: serP(x), estado: x.estado, pedido: x.pedido, entrega: x.entrega || '', entregaH: x.entregaH || '', devueltoH: x.devueltoH || '', limite: x.limite || '', devuelto: x.devuelto || '', renov: x.renov || 0, motivo: x.motivo || '', sol: x.sol || '' })) });
}

function bloqueo(l, b, ps) {
  if (!l) return 'Esta persona no está registrada. Debe registrarse antes de llevarse un libro.';
  if (l.estado === 'Pendiente') return 'El registro está pendiente de aprobación.';
  if (l.estado !== 'Activo') return 'El lector está suspendido.';
  const a = ps.filter(p => p.estado === 'Prestado'), v = a.filter(p => est(p) === 'Vencido'), r = regla(l.tipo);
  if (v.length) return `Tiene ${plural(v.length, 'libro vencido', 'libros vencidos')}. Debe devolver primero: ${v.map(p => p.titulo || titB(p.libro)).join(', ')}.`;
  if (a.length >= r.max) return `Alcanzó su límite de ${plural(r.max, 'libro prestado', 'libros prestados')} como ${l.tipo.toLowerCase()}.`;
  if (b && a.some(p => p.libro === b.id)) return 'Ya tiene un ejemplar de este libro.';
  if (b && disp(b) <= 0) return 'No quedan ejemplares disponibles de este libro.';
  return '';
}
const prestar = ({ lector, libro, sol, orden, servicio, edad, sexo }) => turno(async () => {
  const ser = D.servicios[servicio]; if (!ser || !modo(ser)) falla('Elige el tipo de servicio del préstamo.');
  edad = edadOk(edad); if (!SEXO.some(s => s[0] === sexo)) falla('Elige el sexo.');
  const [l, b, ps, prev] = [await lee('lectores/' + lector), await lee('libros/' + libro), Object.values(await busca('prestamos', 'lector', lector)), orden ? await lee('prestamos/' + orden) : null];
  if (!b) falla('Ese libro ya no está en el catálogo.');
  if (orden && prev?.estado !== 'Solicitado') falla('Esta solicitud ya fue atendida.');
  if (sol && ps.some(p => p.sol === sol)) falla('Esta solicitud ya fue atendida.');
  const m = bloqueo(l, { id: libro, ...b }, ps); if (m) falla(m);
  const o = orden || await numOrden(), h = hoy();
  const p = { pedido: h, pedidoH: hora(), ...prev, orden: o, lector, libro, estado: 'Prestado', entrega: h, entregaH: hora(), limite: venceEl(ser, l.tipo), renov: 0, servicio, por: yo.id, ...(sol ? { sol, pedido: tx(D.solicitudes[lector]?.items?.[sol]?.f, 10) || h, pedidoH: tx(D.solicitudes[lector]?.items?.[sol]?.h, 5) } : {}), ...(l.demo || b.demo ? { demo: true } : {}) };
  await pon('prestamos/' + o, p); await recuenta(libro, p); await anota(libro, { tipo: 'Préstamo', n: 1, motivo: o }); await espejo(lector, p);
  if (l.edad !== edad || l.sexo !== sexo) await cambia('lectores/' + lector, { edad, sexo });
  await guardaAt({ id: idNuevo(), f: h, h: hora(), nombre: nomL(l), tipo: l.tipo, carnet: l.codigo, edad, sexo, servicio, titulo: b.titulo, carrera: l.carrera, por: yo.id, orden: o, ...(p.demo ? { demo: true } : {}) });
  return p;
});
const rechazar = ({ lector, libro, sol, orden }, motivo) => turno(async () => {
  const prev = orden ? await lee('prestamos/' + orden) : null;
  if (orden ? prev?.estado !== 'Solicitado' : Object.values(await busca('prestamos', 'lector', lector)).some(p => p.sol === sol)) falla('Esta solicitud ya fue atendida.');
  const o = orden || await numOrden();
  const p = { pedido: hoy(), pedidoH: hora(), ...prev, orden: o, lector, libro, estado: 'Rechazado', motivo, por: yo.id, ...(sol ? { sol } : {}), ...(D.lectores[lector]?.demo || D.libros[libro]?.demo ? { demo: true } : {}) };
  await pon('prestamos/' + o, p); await espejo(lector, p);
});
const devolver = (o, cond, nota) => turno(async () => {
  const q = await lee('prestamos/' + o); if (q?.estado !== 'Prestado') falla('Esta orden ya fue devuelta.');
  const p = { ...q, estado: 'Devuelto', devuelto: hoy(), devueltoH: hora(), condicion: cond, nota }, b = await lee('libros/' + q.libro);
  await pon('prestamos/' + o, p);
  if (b) { await recuenta(q.libro, p, cond === 'Dañado' ? { dan: b.dan + 1 } : cond === 'Perdido' ? { perd: b.perd + 1 } : {}); await anota(q.libro, { tipo: 'Devolución', n: 1, motivo: o + ' · ' + cond.toLowerCase() + (nota ? ' · ' + nota : '') }); }
  await espejo(q.lector, p);
});
const renovar = o => turno(async () => {
  const q = await lee('prestamos/' + o), l = D.lectores[q?.lector], r = regla(l?.tipo);
  if (q?.estado !== 'Prestado') falla('Esta orden ya fue devuelta.');
  if (modo(D.servicios[q.servicio]) === 'sala') falla('El uso en sala se devuelve el mismo día y no se renueva.');
  if (est(q) === 'Vencido') falla('No se puede renovar un préstamo vencido.');
  if (l?.estado !== 'Activo') falla('El lector no está activo.');
  if ((q.renov || 0) >= r.renov) falla(`Ya usó ${r.renov === 1 ? 'su única renovación' : 'sus ' + r.renov + ' renovaciones'}.`);
  const p = { ...q, limite: mas(q.limite, r.dias), renov: (q.renov || 0) + 1 };
  await pon('prestamos/' + o, p); await espejo(q.lector, p); return p;
});
const mover = (id, tipo, n, motivo) => turno(async () => {
  const b = await lee('libros/' + id); if (!b) falla('Ese libro ya no existe.');
  const d = disp(b), c = {};
  if (tipo === 'Entrada') c.stock = b.stock + n;
  if (tipo === 'Salida') { if (n > d) falla(`Solo hay ${plural(d, 'ejemplar disponible', 'ejemplares disponibles')} para dar salida.`); c.stock = b.stock - n; }
  if (tipo === 'Daño') { if (n > d) falla(`Solo hay ${plural(d, 'ejemplar disponible', 'ejemplares disponibles')}.`); c.dan = b.dan + n; }
  if (tipo === 'Pérdida') { if (n > d) falla(`Solo hay ${plural(d, 'ejemplar disponible', 'ejemplares disponibles')}.`); c.perd = b.perd + n; }
  if (tipo === 'Reparado') { if (n > b.dan) falla(`Hay ${plural(b.dan, 'ejemplar dañado', 'ejemplares dañados')}.`); c.dan = b.dan - n; }
  if (tipo === 'Recuperado') { if (n > b.perd) falla(`Hay ${plural(b.perd, 'ejemplar perdido', 'ejemplares perdidos')}.`); c.perd = b.perd - n; }
  if (tipo === 'Ajuste') { const u = b.prest + b.dan + b.perd; if (n < u) falla(`El stock no puede ser menor que ${u}: son los ejemplares prestados, dañados o perdidos.`); c.stock = n; }
  await cambia('libros/' + id, c); await anota(id, { tipo, n, motivo });
});

// Solicitudes: las que envían los lectores con cuenta y las que ya son orden
function solicitudes() {
  const hechas = new Set(loans().map(p => p.sol).filter(Boolean)), r = loans().filter(p => p.estado === 'Solicitado').map(p => ({ lector: p.lector, libro: p.libro, f: p.pedido, h: p.pedidoH, orden: p.orden, servicio: p.servicio || '' }));
  for (const [u, d] of Object.entries(D.solicitudes)) for (const [sol, i] of Object.entries(d.items || {})) if (!hechas.has(sol) && D.libros[i?.libro] && D.lectores[u]) r.push({ lector: u, libro: i.libro, f: tx(i.f, 10), h: tx(i.h, 5), sol, servicio: tx(i.servicio), edad: tx(i.edad, 3), sexo: tx(i.sexo) });
  return r.sort((a, b) => a.f < b.f ? -1 : 1);
}
const regsPend = () => arr(D.registros).filter(r => !D.lectores[r.id] && !r.devuelto);
const misPend = () => Object.entries(D.sol).filter(([k]) => !D.mis.some(o => o.sol === k)).map(([k, i]) => ({ sol: k, ...i }));

// Registro de servicios: lo que anota el personal (un documento por día) y lo que anota cada lector
const nomS = id => D.servicios[id]?.nombre || 'Servicio eliminado';
const servs = () => arr(D.servicios).sort((x, y) => (x.orden ?? 99) - (y.orden ?? 99) || x.nombre.localeCompare(y.nombre, 'es'));
const atenciones = () => [...Object.entries(D.atenciones).flatMap(([d, x]) => (x.items || []).map(i => ({ ...i, doc: 'atenciones/' + d }))), ...Object.entries(D.usos).flatMap(([u, x]) => Object.entries(x.items || {}).map(([id, i]) => ({ ...i, id, doc: 'usos/' + u })))].map(i => ({ ...i, f: tx(i.f, 10), h: tx(i.h, 5) })).sort((x, y) => x.f + x.h < y.f + y.h ? 1 : -1);
// Modo de un servicio: 'casa' y 'sala' prestan un libro; vacío solo deja registro
const modo = s => s ? s.modo ?? (s.prestamo ? 'casa' : '') : '';
const conLibro = () => servs().filter(modo);
const serP = p => nomS(p.servicio || servs().find(s => modo(s) === 'casa')?.id);
const venceEl = (s, t) => modo(s) === 'sala' ? hoy() : mas(hoy(), regla(t).dias);
const SEXO = [['Masculino', 'Masculino'], ['Femenino', 'Femenino']];
const idNuevo = () => 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
async function guardaAt(x) {
  let k = hoy(), n = 1, d; while ((d = await lee('atenciones/' + k))?.items?.length >= 600) k = hoy() + '-' + ++n;
  await pon('atenciones/' + k, { items: [...d?.items || [], x] });
}
const atiende = x => turno(() => guardaAt(x));
const campo = { edad: (id, v, e = 'required') => `<label>Edad<input id="${id}" name="edad" type="number" min="1" max="120" inputmode="numeric" value="${esc(v)}" ${e}></label>`, sexo: (id, v, e = 'required') => `<label>Sexo<select id="${id}" name="sexo" ${e}>${opc(SEXO, v, 'Elige')}</select></label>`, servicio: (id, v, l, e = 'required') => `<label>Tipo de servicio<select id="${id}" name="servicio" ${e}>${opc(l.map(s => [s.id, s.nombre]), v, 'Elige')}</select></label>` };
const camposS = (x, propio) => `<div class="grid2"><label>Nombre completo<input id="s-nombre" name="nombre" required maxlength="100" value="${esc(x.nombres ? x.nombres + ' ' + x.apellidos : '')}"></label><label>Tipo de participante<select id="s-tipo" name="tipo" required>${opc([['Estudiante', 'Estudiante'], ['Docente', 'Docente']], x.tipo, 'Elige')}</select></label><label>Carnet (si es docente, N/A)<input id="s-carnet" name="carnet" required maxlength="20" value="${esc(x.codigo)}"></label>${campo.edad('s-edad', x.edad)}${campo.sexo('s-sexo', x.sexo)}</div><fieldset class="serv"><legend>Tipo de servicio</legend>${servs().map(s => `<label><input type="radio" id="sv-${esc(s.id)}" name="servicio" value="${esc(s.id)}" required><span>${esc(s.nombre)}</span></label>`).join('')}</fieldset><label>Título del libro (si aplica)<input id="s-titulo" name="titulo" maxlength="140" list="s-lib" autocomplete="off"></label><datalist id="s-lib">${arr(D.libros).map(b => `<option value="${esc(b.titulo)}">`).join('')}</datalist><label>Carrera<select id="s-carrera" name="carrera" required>${opcCar(x.carrera)}</select></label><button class="b p">${propio ? 'Registrar mi uso' : 'Registrar servicio'}</button>`;
const opcCar = v => { const l = lista(D.carreras).map(c => [c[1], c[1]]); if (v && !l.some(c => c[0] === v)) l.push([v, v]); return opc(l, v, 'Elige'); };

// Navegación
const I = { servicios: '<path d="M9 4h6v3H9zM9 5H5v16h14V5h-4M8.5 13l2.5 2.5 4.5-5"/>', panel: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>', catalogo: '<path d="M4 5a2 2 0 0 1 2-2h13v18H6a2 2 0 0 1-2-2zM4 18a2 2 0 0 1 2-2h13"/>', prestamos: '<path d="M4 8h15l-4-4M20 16H5l4 4"/>', usuarios: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M17 4a4 4 0 0 1 0 8M19 15c2 1 3 3 3 6"/>', inventario: '<path d="M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9"/>', materias: '<path d="M3 12V4h8l10 10-8 8zM7.5 8.5v0"/>', reportes: '<path d="M6 3h9l4 4v14H6zM9 12h7M9 16h7M9 8h3"/>', configuracion: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', mis: '<path d="M6 3h12v18l-6-4-6 4z"/>', registro: '<path d="M3 5h18v14H3zM14 10h4M14 14h4"/><circle cx="8.5" cy="10.5" r="2"/><path d="M5.5 16c0-2 1-3 3-3s3 1 3 3"/>', mas: '<path d="M4 7h16M4 12h16M4 17h16"/>' };
const ico = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
function secciones() {
  if (!esStaff()) return [['catalogo', 'Catálogo'], ['servicios', 'Servicios'], ['mis', 'Mis préstamos'], ['registro', 'Mi registro']];
  return [['panel', 'Panel'], ['prestamos', 'Préstamos', solicitudes().length], ['servicios', 'Servicios'], ['catalogo', 'Catálogo'], ['usuarios', 'Usuarios', regsPend().length + arr(D.lectores).filter(l => l.estado === 'Pendiente').length], ['inventario', 'Inventario'], ...(esAdmin() ? [['materias', 'Materias y listas']] : []), ['reportes', 'Reportes'], ...(esAdmin() ? [['configuracion', 'Configuración']] : [])];
}
function nav() {
  const s = secciones(), movil = s.length > 4;
  $('#nav').innerHTML = s.map(([k, t, n], i) => `<button data-a="ir:${k}" class="${movil && i > 3 ? 'x' : ''}" ${S.v === k ? 'aria-current="page"' : ''}>${ico(k)}<span>${t}</span>${n ? `<i>${n}</i>` : ''}</button>`).join('') + (movil ? `<button id="masb" data-a="mas">${ico('mas')}<span>Más</span>${s.slice(4).some(x => x[2]) ? `<i>${s.slice(4).reduce((t, x) => t + (x[2] || 0), 0)}</i>` : ''}</button>` : staff && S.lector ? `<button id="masb" data-a="modo">${ico('panel')}<span>Administrar</span></button>` : '');
  $('#inst').textContent = D.config.general?.nombre || 'Biblioteca Universitaria';
  $('#quien').innerHTML = `<div><b>${esc(yo.name || 'Invitado')}</b><br>${admin ? 'Administrador' : staff ? 'Bibliotecario' : 'Lector'}</div>${staff ? `<button data-a="modo">${S.lector ? 'Volver a administrar' : 'Ver como lector'}</button>` : ''}`;
}
function ir(v) {
  const s = secciones().map(x => x[0]); if (!s.includes(v)) v = s[0];
  S.v = v; if (location.hash !== '#' + v) try { history.replaceState(null, '', '#' + v); } catch { }
  nav(); const e = $('#view'); e.innerHTML = V[v].marco(); V[v].pinta?.(); e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); scrollTo(0, 0);
}
let pend = 0;
function pinta() { if (!listo || pend) return; pend = requestAnimationFrame(() => { pend = 0; if (!secciones().some(x => x[0] === S.v)) return ir(''); nav(); V[S.v].pinta?.(); if (modalAct && M[modalAct.n].vivo) abre(modalAct.n, modalAct.a, true); }); }
const pon1 = (id, h) => { const e = $(id); if (e && e._h !== h) { e.innerHTML = h; e._h = h; } };
const opc = (o, s, t) => (t ? `<option value="">${t}</option>` : '') + o.map(([v, n]) => `<option value="${esc(v)}" ${v === s ? 'selected' : ''}>${esc(n)}</option>`).join('');
const lista = o => arr(o).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map(x => [x.id, x.nombre]);
const cab = (t, s, b = '') => `<div class="row sp"><div style="flex:1 1 260px"><h1>${t}</h1>${s ? `<p class="mute" id="sub">${s}</p>` : ''}</div>${b}</div>`;

const filaP = (p, quien = true) => {
  const e = est(p), l = D.lectores[p.lector];
  return `<tr><td class="num"><b>${esc(p.orden)}</b></td>${quien ? `<td>${esc(nomL(l))}<br><span class="mute sm">${esc(l?.codigo || '')}</span></td>` : ''}<td>${esc(titB(p.libro))}<br><span class="mute sm">${esc(serP(p))}</span></td><td>${tagE(e)}</td><td>${fh(p.entrega || p.pedido, p.entrega ? p.entregaH : p.pedidoH)}${p.entrega ? '' : '<br><span class="mute sm">Solicitado</span>'}</td><td>${p.estado === 'Prestado' ? fch(p.limite) + '<br>' + plazo(p) : p.estado === 'Devuelto' ? fh(p.devuelto, p.devueltoH) + '<br><span class="mute sm">' + esc(p.condicion) + '</span>' : esc(p.motivo || '')}</td><td><div class="row" style="gap:6px">${p.estado === 'Prestado' ? `<button class="b s p" data-a="m:devolver:${esc(p.orden)}">Devolver</button>${e === 'Vencido' || modo(D.servicios[p.servicio]) === 'sala' ? '' : `<button class="b s" data-a="renovar:${esc(p.orden)}">Renovar</button>`}` : ''}${p.entrega ? `<button class="b s" data-a="m:recibo:${esc(p.orden)}">Comprobante</button>` : ''}</div></td></tr>`;
};
const tablaP = (r, q = true) => `<div class="scroll"><table class="stack"><thead><tr><th>Orden</th>${q ? '<th>Lector</th>' : ''}<th>Libro</th><th>Estado</th><th>Entregado</th><th>Límite o devolución</th><th></th></tr></thead><tbody>${r.map(p => filaP(p, q)).join('')}</tbody></table></div>`;
const nuevo = (a, b) => a.orden < b.orden ? 1 : -1;

const V = {
  panel: {
    marco: () => cab('Panel de la biblioteca', ' ', '<button class="b p" data-a="ir:prestamos">Nuevo préstamo</button>') + '<div class="kpis" id="kp"></div><div class="shelf"><h2>Libros más solicitados</h2><div class="lomos" id="lm"></div><div class="tabla"></div></div><div class="duo"><section class="caja"><h2>Servicios por día</h2><p class="mute sm">Últimos 14 días</p><div class="meses fino" id="pd"></div></section><section class="caja"><h2>Horas con más movimiento</h2><p class="mute sm">Servicios de los últimos 30 días</p><div class="meses fino" id="ph"></div></section><section class="caja"><h2>Última actividad</h2><div id="ua"></div></section><div style="display:grid;gap:18px;align-content:start"><section class="caja"><h2>Préstamos por mes</h2><div class="meses" id="ms"></div></section><section class="caja"><h2>Stock bajo</h2><div id="sb"></div></section></div><section class="caja"><h2>Vencidos</h2><div id="vn"></div></section><section class="caja"><h2>Solicitudes pendientes</h2><div id="sp"></div></section></div>',
    pinta() {
      const B = arr(D.libros), P = loans(), pr = P.filter(p => p.estado === 'Prestado'), ven = pr.filter(p => est(p) === 'Vencido').sort((a, b) => a.limite < b.limite ? -1 : 1), sol = solicitudes(), low = B.filter(b => disp(b) <= b.min).sort((a, b) => disp(a) - disp(b));
      $('#sub').textContent = `${fh(hoy(), hora())}${B.some(b => b.demo) ? ' · Con datos de prueba ficticios' : ''}`;
      const k = (n, t, a, c = '') => `<button class="${n ? c : ''}" data-a="${a}"><b class="num">${n}</b>${t}</button>`;
      pon1('#kp', k(B.length, 'Títulos', 'ir:catalogo') + k(B.reduce((s, b) => s + b.stock, 0), 'Ejemplares', 'ir:inventario') + k(pr.length, 'Prestados', 'pre:activos') + k(ven.length, 'Vencidos', 'pre:vencidos', 'mal') + k(sol.length, 'Solicitudes', 'pre:solicitudes', 'am') + k(low.length, 'Con stock bajo', 'inv:bajo', 'am') + k(atenciones().filter(x => x.f.slice(0, 7) === hoy().slice(0, 7)).length, 'Servicios este mes', 'ir:servicios'));
      const top = B.filter(b => b.veces).sort((a, b) => b.veces - a.veces || a.titulo.localeCompare(b.titulo)).slice(0, 12), mx = top[0]?.veces || 1;
      pon1('#lm', top.map(b => `<button class="lomo ${col(b)}" style="height:${Math.round(52 + 46 * b.veces / mx)}%" data-a="m:libro:${esc(b.id)}" aria-label="${esc(b.titulo)}: ${plural(b.veces, 'préstamo', 'préstamos')}" title="${esc(b.titulo)}"><span>${esc(b.titulo)}</span><b>${b.veces}</b></button>`).join('') || '<p style="align-self:center">Aún no hay préstamos registrados.</p>');
      const h = hoy(), M6 = [...Array(6)].map((_, i) => { const d = new Date(+h.slice(0, 4), h.slice(5, 7) - 6 + i, 1); return d.getFullYear() + '-' + p2(d.getMonth() + 1); }), c = M6.map(m => P.filter(p => p.entrega?.startsWith(m)).length), mm = Math.max(1, ...c);
      pon1('#ms', M6.map((m, i) => `<div><b class="num">${c[i]}</b><s style="height:${c[i] / mm * 72}%"></s>${MES[m.slice(5) - 1]}</div>`).join(''));
      const AT = atenciones(), barras = (id, v, d) => { const mx = Math.max(1, ...v.map(x => x[1])); pon1(id, v.map(([n, c, t]) => `<div title="${esc(t)}: ${plural(c, 'servicio', 'servicios')}"><b class="num">${c || ''}</b><s style="height:${c / mx * 72}%"></s>${n}</div>`).join('')); };
      barras('#pd', [...Array(14)].map((_, i) => { const f = mas(h, i - 13); return [+f.slice(8), AT.filter(x => x.f === f).length, fch(f)]; }));
      const des = mas(h, -29), hs = AT.filter(x => x.f >= des && hr(x.h)).map(x => +x.h.slice(0, 2)), h1 = Math.min(7, ...hs), h2 = Math.max(18, ...hs);
      barras('#ph', [...Array(h2 - h1 + 1)].map((_, i) => { const k = h1 + i; return [(k % 12 || 12) + (k < 12 ? 'a' : 'p'), hs.filter(x => x === k).length, hr(p2(k) + ':00')]; }));
      const act = [...AT.slice(0, 8).map(x => [x.f, x.h, nomS(x.servicio), x.nombre]), ...P.filter(p => p.devuelto).map(p => [p.devuelto, p.devueltoH || '', 'Devolución: ' + titB(p.libro), nomL(D.lectores[p.lector])])].sort((x, y) => x[0] + x[1] < y[0] + y[1] ? 1 : -1).slice(0, 6);
      pon1('#ua', act.map(([f, k, t, n]) => `<div class="li"><div><b>${esc(tx(t))}</b><br><span class="mute sm">${esc(tx(n))}</span></div><span class="sm num" style="text-align:right">${f === h ? 'Hoy' : fch(f)}<br><b>${hr(k)}</b></span></div>`).join('') || vacio('Sin actividad', 'Los préstamos y servicios aparecerán aquí.'));
      pon1('#vn', ven.slice(0, 5).map(p => `<div class="li"><div><b>${esc(titB(p.libro))}</b><br><span class="mute sm">${esc(nomL(D.lectores[p.lector]))} · ${esc(p.orden)}</span></div>${plazo(p)}</div>`).join('') || vacio('Todo al día', 'Ningún préstamo está vencido.'));
      pon1('#sp', sol.slice(0, 5).map(s => `<div class="li"><div><b>${esc(titB(s.libro))}</b><br><span class="mute sm">${esc(nomL(D.lectores[s.lector]))} · ${fh(s.f, s.h)}</span></div><button class="b s" data-a="pre:solicitudes">Atender</button></div>`).join('') || vacio('Sin solicitudes', 'Aquí aparecerán los pedidos de los lectores.'));
      pon1('#sb', low.slice(0, 5).map(b => `<div class="li"><div><b>${esc(b.titulo)}</b><br><span class="mute sm">${disp(b)} de ${b.stock} disponibles · mínimo ${b.min}</span></div>${tag(...estB(b))}</div>`).join('') || vacio('Inventario sano', 'Todos los títulos superan su mínimo.'));
    }
  },
  catalogo: {
    marco: () => cab('Catálogo', ' ') + `<div class="fil"><label class="g">Buscar<input id="cq" type="search" placeholder="Título, autor, ISBN o código" value="${esc(S.cat.q)}" data-s="cat.q"></label><label>Materia<select id="cm" data-s="cat.mat"></select></label><label>Categoría<select id="cc" data-s="cat.categ"></select></label><label>Disponibilidad<select id="cd" data-s="cat.disp">${opc([['si', 'Con ejemplares'], ['pocas', 'Pocas unidades'], ['no', 'Agotados']], S.cat.disp, 'Todas')}</select></label><label>Ordenar por<select id="co" data-s="cat.ord">${opc([['titulo', 'Título'], ['autor', 'Autor'], ['anio', 'Más recientes'], ['veces', 'Popularidad']], S.cat.ord)}</select></label></div><div class="cat" id="cg"></div>`,
    pinta() {
      const f = S.cat, q = norm(f.q);
      if (document.activeElement?.id !== 'cm') pon1('#cm', opc(lista(D.materias), f.mat, 'Todas'));
      if (document.activeElement?.id !== 'cc') pon1('#cc', opc(lista(D.categorias), f.categ, 'Todas'));
      const r = arr(D.libros).filter(b => (!q || norm([b.titulo, b.autor, b.isbn, b.id, nomM(b.materia)].join(' ')).includes(q)) && (!f.mat || b.materia === f.mat) && (!f.categ || b.categoria === f.categ) && (!f.disp || (f.disp === 'no' ? disp(b) <= 0 : f.disp === 'pocas' ? estB(b)[0] === 'am' : disp(b) > 0)))
        .sort((a, b) => f.ord === 'anio' ? b.anio - a.anio : f.ord === 'veces' ? b.veces - a.veces : String(a[f.ord]).localeCompare(String(b[f.ord]), 'es'));
      $('#sub').textContent = plural(r.length, 'título', 'títulos') + (r.length < Object.keys(D.libros).length ? ' de ' + Object.keys(D.libros).length : '');
      pon1('#cg', r.map(b => `<button class="lib" data-a="m:libro:${esc(b.id)}">${port(b)}<span class="sm mute">${esc(b.autor)}</span><span class="row" style="gap:6px">${tag(...estB(b))}<span class="sm num">${Math.max(0, disp(b))} de ${b.stock}</span></span></button>`).join('') || `<div style="grid-column:1/-1">${Object.keys(D.libros).length ? vacio('Sin coincidencias', 'Prueba con otra palabra o quita algún filtro.', '<button class="b" data-a="limpia">Quitar filtros</button>') : vacio('El catálogo está vacío', 'Cuando se agreguen libros aparecerán aquí.')}</div>`);
    }
  },
  prestamos: {
    marco: () => cab('Préstamos y devoluciones', '') + `<section class="caja"><h2>Nuevo préstamo</h2><div class="most"><div style="display:grid;gap:12px;align-content:start"><label>Código o nombre del lector<input id="mc" autocomplete="off" placeholder="EST-2026-0001" value="${esc(S.mos.cod)}" data-s="mos.cod"></label><div id="mf"></div><div class="grid2">${campo.edad('me', S.mos.edad, 'data-s="mos.edad"')}${campo.sexo('ms2', S.mos.sexo, 'data-s="mos.sexo"')}</div></div><div style="display:grid;gap:12px;align-content:start">${campo.servicio('mt', S.mos.ser, servs(), 'data-s="mos.ser"')}<label><span id="ml">Libro</span><input id="mq" type="search" autocomplete="off" placeholder="Título, autor o código" value="${esc(S.mos.q)}" data-s="mos.q"></label><div id="mr"></div></div></div><div id="mx"></div></section><div class="row sp"><div class="seg" id="pt"></div><input id="pq" type="search" style="max-width:320px" placeholder="Buscar orden, lector o libro" aria-label="Buscar en las órdenes" value="${esc(S.pre.q)}" data-s="pre.q"></div><div class="caja" id="pl"></div>`,
    pinta() {
      const m = S.mos, l = lectorDe(m.cod), ser = D.servicios[m.ser], md = modo(ser), b = D.libros[m.libro] && { id: m.libro, ...D.libros[m.libro] }, c = m.cod.trim();
      if (l && m.para !== l.id) { m.para = l.id; $('#me').value = m.edad = l.edad ?? ''; $('#ms2').value = m.sexo = l.sexo ?? ''; }
      $('#ml').textContent = ser && !md ? 'Título del libro (si aplica)' : 'Libro';
      let h = '<p class="mute sm">Escribe el código para ver la ficha del lector.</p>';
      if (l) {
        const a = deL(l.id).filter(p => p.estado === 'Prestado'), x = bloqueo(l, null, deL(l.id));
        h = `<div class="ficha"><div class="row sp"><h3>${esc(nomL(l))}</h3>${tagE(l.estado)}</div><span class="sm">${esc(l.codigo)} · ${esc(l.tipo)} · ${esc(l.carrera)}</span><span class="sm">${a.length} de ${regla(l.tipo).max} libros prestados</span>${x ? `<div class="aviso mal">${esc(x)}</div>` : ''}${l.estado === 'Pendiente' ? `<button class="b s" data-a="estado:${esc(l.id)}:Activo">Aprobar registro</button>` : ''}</div>`;
      } else if (c) {
        const s = c.length > 1 ? arr(D.lectores).filter(z => norm(nomL(z) + ' ' + z.codigo).includes(norm(c))).slice(0, 5) : [];
        h = s.length ? s.map(z => `<button class="pick" data-a="elige:${esc(z.codigo)}"><div></div><div><b>${esc(nomL(z))}</b><br><span class="mute sm">${esc(z.codigo)} · ${esc(z.tipo)}</span></div></button>`).join('') : `<div class="aviso">No existe un lector con «${esc(c)}». Debe registrarse antes de llevarse un libro.</div><button class="b" data-a="m:lector:nuevo ${esc(c)}">Registrar lector</button>`;
      }
      pon1('#mf', h);
      const q = norm(m.q), r = ser && !md ? [] : b ? [b] : q ? arr(D.libros).filter(z => norm([z.titulo, z.autor, z.id, z.isbn].join(' ')).includes(q)).slice(0, 5) : [];
      pon1('#mr', r.map(z => `<button class="pick" data-a="libro:${esc(z.id)}" aria-pressed="${z.id === m.libro}">${port(z, 'mini')}<div><b>${esc(z.titulo)}</b><br><span class="mute sm">${esc(z.id)} · Estante ${esc(z.estante)}, nivel ${esc(z.nivel)}</span></div>${tag(...estB(z))}</button>`).join('') || `<p class="mute sm">${ser && !md ? 'Este servicio no presta libro, solo queda registrado.' : q ? 'Ningún libro coincide.' : 'Busca y elige el libro.'}</p>`);
      const x = l && b && (md || !ser) ? bloqueo(l, b, deL(l.id)) : '', faltan = [!ser && 'el tipo de servicio', !m.edad && 'la edad', !m.sexo && 'el sexo', (md || !ser) && !b && 'el libro'].filter(Boolean);
      pon1('#mx', !l ? '' : x ? `<div class="aviso mal">${esc(x)}</div>` : faltan.length ? `<div class="aviso">Falta ${faltan.length > 1 ? faltan.slice(0, -1).join(', ') + ' y ' + faltan.at(-1) : faltan[0]}.</div>` : !md ? `<div class="aviso ok row sp"><span>${esc(ser.nombre)}</span><button class="b p" id="conf" data-a="sirve">Registrar servicio</button></div>` : `<div class="aviso ok row sp"><span>${esc(ser.nombre)}<br>${md === 'sala' ? 'Uso en sala: <b>se devuelve hoy</b>' : `Fecha límite: <b>${fch(venceEl(ser, l.tipo))}</b> (${regla(l.tipo).dias} días)`}</span><button class="b p" id="conf" data-a="presta">Confirmar préstamo</button></div>`);
      const P = loans(), sol = solicitudes(), t = S.pre.tab, act = P.filter(p => p.estado === 'Prestado'), ven = act.filter(p => est(p) === 'Vencido');
      pon1('#pt', [['activos', 'Prestados', act.length], ['vencidos', 'Vencidos', ven.length], ['solicitudes', 'Solicitudes', sol.length], ['historial', 'Historial', P.length]].map(([k, n, c]) => `<button data-a="pre:${k}" aria-pressed="${t === k}">${n} <span class="num">${c}</span></button>`).join(''));
      const pq = norm(S.pre.q), ok = p => !pq || norm([p.orden, nomL(D.lectores[p.lector]), D.lectores[p.lector]?.codigo, titB(p.libro)].join(' ')).includes(pq);
      if (t === 'solicitudes') return pon1('#pl', sol.filter(ok).map(s => { const L = D.lectores[s.lector], z = bloqueo(L, { id: s.libro, ...D.libros[s.libro] }, deL(s.lector)), a = esc(s.orden || s.lector + ' ' + s.sol); return `<div class="li" style="flex-wrap:wrap"><div style="flex:1 1 260px"><b>${esc(titB(s.libro))}</b> ${tagE('Solicitado')}<br><span class="mute sm">${esc(nomL(L))} · ${esc(L?.codigo)} · ${fh(s.f, s.h)}${s.orden ? ' · ' + esc(s.orden) : ''}${s.servicio ? '<br>' + esc(nomS(s.servicio)) : ''}</span>${z ? `<div class="aviso mal sm" style="margin-top:6px">${esc(z)}</div>` : ''}</div><div class="row"><button class="b s p" ${z ? 'disabled' : ''} data-a="m:entregar:${a}">Entregar</button><button class="b s d" data-a="m:rechazar:${a}">Rechazar</button></div></div>`; }).join('') || vacio('No hay solicitudes', 'Los pedidos de los lectores llegarán aquí.'));
      const r2 = (t === 'activos' ? act.sort((a, b) => a.limite < b.limite ? -1 : 1) : t === 'vencidos' ? ven.sort((a, b) => a.limite < b.limite ? -1 : 1) : P.sort(nuevo)).filter(ok);
      pon1('#pl', r2.length ? tablaP(r2.slice(0, S.pre.n)) + (r2.length > S.pre.n ? '<button class="b" data-a="masp">Ver más órdenes</button>' : '') : vacio('Nada por aquí', pq ? 'Ninguna orden coincide con la búsqueda.' : t === 'vencidos' ? 'No hay préstamos vencidos.' : 'Las órdenes aparecerán aquí.'));
    }
  },
  usuarios: {
    marco: () => cab('Usuarios', ' ', '<button class="b p" data-a="m:lector:nuevo">Registrar lector</button>') + `<div id="rp"></div><div class="fil"><label class="g">Buscar<input id="uq" type="search" placeholder="Nombre, código o carrera" value="${esc(S.usu.q)}" data-s="usu.q"></label><label>Mostrar<select id="ue" data-s="usu.est">${opc(['Estudiante', 'Docente', 'Activo', 'Pendiente', 'Suspendido'].map(x => [x, { Estudiante: 'Estudiantes', Docente: 'Docentes', Activo: 'Activos', Pendiente: 'Pendientes', Suspendido: 'Suspendidos' }[x]]), S.usu.est, 'Todos')}</select></label></div><div class="caja" id="ul"></div>`,
    pinta() {
      const T = arr(D.lectores), R = regsPend(), q = norm(S.usu.q), f = S.usu.est;
      $('#sub').textContent = `${plural(T.filter(l => l.tipo === 'Estudiante').length, 'estudiante', 'estudiantes')} y ${plural(T.filter(l => l.tipo === 'Docente').length, 'docente', 'docentes')}`;
      pon1('#rp', R.length ? `<section class="caja" style="border:2px solid var(--acc)"><h2>Registros por aprobar</h2><div>${R.map(r => `<div class="li"><div><b>${esc(tx(r.nombres) + ' ' + tx(r.apellidos))}</b><br><span class="mute sm">${esc(tx(r.codigo))} · ${esc(tx(r.tipo))} · ${esc(tx(r.carrera))} · ${fh(tx(r.enviado, 10), tx(r.enviadoH, 5))}</span></div><button class="b s p" data-a="m:aprobar:${esc(r.id)}">Revisar</button></div>`).join('')}</div></section>` : '');
      const r = T.filter(l => (!q || norm([nomL(l), l.codigo, l.carrera, l.correo].join(' ')).includes(q)) && (!f || l.tipo === f || l.estado === f)).sort((a, b) => (b.estado === 'Pendiente') - (a.estado === 'Pendiente') || nomL(a).localeCompare(nomL(b), 'es'));
      pon1('#ul', r.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Código</th><th>Nombre</th><th>Carrera</th><th>Estado</th><th>Préstamos</th><th></th></tr></thead><tbody>${r.map(l => { const a = deL(l.id).filter(p => p.estado === 'Prestado'), v = a.filter(p => est(p) === 'Vencido').length; return `<tr><td class="num">${esc(l.codigo)}</td><td><b>${esc(nomL(l))}</b><br><span class="mute sm">${esc(l.tipo)}</span></td><td>${esc(l.carrera)}</td><td>${tagE(l.estado)}</td><td>${a.length} de ${regla(l.tipo).max} ${v ? tag('mal', plural(v, 'vencido', 'vencidos')) : ''}</td><td><div class="row" style="gap:6px">${l.estado === 'Pendiente' ? `<button class="b s p" data-a="estado:${esc(l.id)}:Activo">Aprobar</button>` : ''}<button class="b s" data-a="m:ficha:${esc(l.id)}">Ver ficha</button></div></td></tr>`; }).join('')}</tbody></table></div>` : vacio('Sin lectores', q || f ? 'Nadie coincide con la búsqueda.' : 'Registra al primer estudiante o docente.'));
    }
  },
  inventario: {
    marco: () => cab('Inventario', ' ', '<button class="b p" data-a="m:editar:nuevo">Agregar libro</button>') + `<div class="fil"><label class="g">Buscar<input id="iq" type="search" placeholder="Título, código o estante" value="${esc(S.inv.q)}" data-s="inv.q"></label><label>Mostrar<select id="if" data-s="inv.f">${opc([['bajo', 'Stock bajo'], ['agot', 'Agotados'], ['dan', 'Con daños o pérdidas']], S.inv.f, 'Todos')}</select></label></div><div class="caja" id="il"></div>`,
    pinta() {
      const T = arr(D.libros), q = norm(S.inv.q), f = S.inv.f, u = k => T.reduce((s, b) => s + b[k], 0);
      $('#sub').textContent = `${plural(u('stock'), 'ejemplar', 'ejemplares')}: ${u('prest')} prestados, ${u('dan')} dañados, ${u('perd')} perdidos`;
      const r = T.filter(b => (!q || norm([b.titulo, b.id, b.estante, b.autor].join(' ')).includes(q)) && (!f || (f === 'bajo' ? disp(b) <= b.min : f === 'agot' ? disp(b) <= 0 : b.dan + b.perd > 0))).sort((a, b) => a.id < b.id ? -1 : 1);
      pon1('#il', r.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Código</th><th>Libro</th><th>Ubicación</th><th class="r">Total</th><th class="r">Prestados</th><th class="r">Dañados o perdidos</th><th class="r">Disponibles</th><th>Estado</th><th></th></tr></thead><tbody>${r.map(b => `<tr><td class="num">${esc(b.id)}</td><td><b>${esc(b.titulo)}</b></td><td>${esc(b.estante)}, nivel ${esc(b.nivel)}</td><td class="r num">${b.stock}</td><td class="r num">${b.prest}</td><td class="r num">${b.dan + b.perd}</td><td class="r num"><b>${disp(b)}</b></td><td>${tag(...estB(b))}</td><td><div class="row" style="gap:6px;flex-wrap:nowrap"><button class="b s" data-a="m:mover:${esc(b.id)}">Stock</button><button class="b s" data-a="m:libro:${esc(b.id)}">Ver</button></div></td></tr>`).join('')}</tbody></table></div>` : vacio('Sin libros', q || f ? 'Ningún libro coincide.' : 'Agrega el primer libro.'));
    }
  },
  servicios: {
    marco: () => esStaff() ? cab('Servicios', ' ') + `<div class="serdos"><form class="caja" id="f-serv"><h2>Registrar un servicio</h2>${camposS({})}</form><section class="caja"><h2 id="st">Este mes</h2><div id="sm"></div></section></div><div class="fil"><label class="g">Buscar<input id="sq" type="search" placeholder="Nombre, carnet, carrera o libro" value="${esc(S.ser.q)}" data-s="ser.q"></label><label>Servicio<select id="ss" data-s="ser.s">${opc(servs().map(s => [s.id, s.nombre]), S.ser.s, 'Todos')}</select></label></div><div class="caja" id="sl"></div>` : cab('Servicios de la biblioteca', 'Registra aquí el servicio que vienes a usar.') + `<form class="caja" id="f-uso">${camposS(D.mio, true)}</form><section class="caja"><h2>Mis registros</h2><div id="su"></div></section>`,
    pinta() {
      if (!esStaff()) return pon1('#su', Object.entries(D.uso).map(([id, x]) => ({ id, ...x })).sort((x, y) => x.f + x.h < y.f + y.h ? 1 : -1).map(x => `<div class="li"><div><b>${esc(nomS(x.servicio))}</b><br><span class="mute sm">${fh(x.f, x.h)}${x.titulo ? ' · ' + esc(x.titulo) : ''}</span></div></div>`).join('') || vacio('Sin registros', 'Cuando uses un servicio aparecerá aquí.'));
      const T = atenciones(), h = hoy(), m = T.filter(x => x.f.slice(0, 7) === h.slice(0, 7)), c = servs().map(s => [s.nombre, m.filter(x => x.servicio === s.id).length]).sort((x, y) => y[1] - x[1]), mx = Math.max(1, ...c.map(x => x[1]));
      $('#sub').textContent = `${plural(T.filter(x => x.f === h).length, 'registro', 'registros')} hoy, ${m.length} este mes`;
      pon1('#sm', c.map(([n, k]) => `<div class="bar"><span>${esc(n)}</span><b class="num">${k}</b><i style="width:${k / mx * 100}%"></i></div>`).join('') || vacio('Sin servicios', 'Agrégalos en Materias y listas.'));
      const q = norm(S.ser.q), r = T.filter(x => (!S.ser.s || x.servicio === S.ser.s) && (!q || norm([x.nombre, x.carnet, x.carrera, x.titulo].join(' ')).includes(q)));
      pon1('#sl', r.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Fecha</th><th>Persona</th><th>Servicio</th><th>Carrera</th><th>Edad y sexo</th><th></th></tr></thead><tbody>${r.slice(0, S.ser.n).map(x => `<tr><td class="num">${fch(x.f)}<br><span class="mute sm">${hr(x.h)}</span></td><td><b>${esc(tx(x.nombre))}</b><br><span class="mute sm">${esc(tx(x.tipo))} · ${esc(tx(x.carnet))}</span></td><td>${esc(nomS(x.servicio))}${x.titulo ? `<br><span class="mute sm">${esc(tx(x.titulo, 140))}</span>` : ''}</td><td>${esc(tx(x.carrera))}</td><td>${esc(tx(x.edad, 3))}, ${esc(tx(x.sexo))}</td><td><button class="b s d" data-a="m:borraAt:${esc(x.doc)} ${esc(x.id)}">Eliminar</button></td></tr>`).join('')}</tbody></table></div>${r.length > S.ser.n ? '<button class="b" data-a="mass">Ver más registros</button>' : ''}` : vacio('Sin registros', q || S.ser.s ? 'Ningún registro coincide.' : 'Los servicios que registres aparecerán aquí.'));
    }
  },
  materias: {
    marco: () => cab('Materias y listas', 'Organizan el catálogo, los servicios y los formularios.') + '<div class="duo">' + Object.entries(TAX).map(([k, [t, u]]) => `<section class="caja"><h2>${t}</h2><form class="row" id="f-${k}"><input id="n-${k}" name="nombre" required maxlength="90" style="flex:1 1 180px;width:auto" placeholder="Agregar ${u}" aria-label="Agregar ${u}"><button class="b p">Agregar</button></form><div id="l-${k}"></div></section>`).join('') + '</div>',
    pinta() {
      for (const k in TAX) pon1('#l-' + k, (k === 'servicios' ? servs().map(s => [s.id, s.nombre]) : lista(D[k])).map(([id, n]) => `<div class="li"><div><b>${esc(n)}</b><br><span class="mute sm">${plural(usos(k, id), TAX[k][2], TAX[k][3])}</span></div><div class="row" style="gap:6px"><button class="b s" data-a="m:renombrar:${k} ${esc(id)}">Editar</button><button class="b s d" data-a="m:borraTax:${k} ${esc(id)}">Eliminar</button></div></div>`).join('') || vacio('Lista vacía', 'Agrega el primer elemento.'));
    }
  },
  reportes: {
    marco: () => cab('Reportes', '', '<button class="b p" id="csvb" data-a="csv">Exportar CSV</button>') + `<div class="fil"><label>Reporte<select id="rt" data-s="rep.tipo">${opc([['vencidos', 'Préstamos vencidos'], ['libros', 'Libros más prestados'], ['lectores', 'Lectores más activos'], ['prestamos', 'Historial de préstamos'], ['servicios', 'Servicios brindados'], ['carreras', 'Servicios por carrera'], ['asistencia', 'Registro de asistencia'], ['inventario', 'Inventario']], S.rep.tipo)}</select></label><label>Desde<input id="ra" type="date" value="${esc(S.rep.a)}" data-s="rep.a"></label><label>Hasta<input id="rb" type="date" value="${esc(S.rep.b)}" data-s="rep.b"></label></div><div class="caja" id="rl"></div>`,
    pinta() {
      const [h, r] = reporte(), inv = S.rep.tipo === 'inventario'; $('#csvb').hidden = !descargas; $('#ra').disabled = $('#rb').disabled = inv;
      pon1('#rl', (inv ? '<p class="mute sm">El inventario muestra la situación actual, sin filtro de fechas.</p>' : '') + (r.length ? `<div class="scroll"><table class="stack"><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${r.slice(0, 300).map(f => `<tr>${f.map(c => `<td class="num">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${r.length > 300 ? `<p class="mute sm">Se muestran 300 de ${r.length} filas. El CSV las incluye todas.</p>` : ''}` : vacio('Sin resultados', 'No hay datos para este reporte en las fechas elegidas.')));
    }
  },
  configuracion: {
    marco: () => { const r = t => { const x = regla(t); return `<fieldset style="border:1px solid var(--line);border-radius:10px;padding:14px;display:grid;gap:12px;margin:0"><legend><b>${t}</b></legend>${[['dias', 'Días de préstamo', 1, 120], ['max', 'Máximo de libros', 1, 50], ['renov', 'Renovaciones', 0, 20]].map(([k, n, a, b]) => `<label>${n}<input id="r-${t}-${k}" name="${t}.${k}" type="number" min="${a}" max="${b}" required value="${x[k]}"></label>`).join('')}</fieldset>`; };
      return cab('Configuración', '') + `<div class="duo"><form class="caja" id="f-reglas"><h2>Reglas de préstamo</h2><div class="grid2">${r('Estudiante')}${r('Docente')}</div><p class="mute sm">Se aplican a los préstamos y renovaciones nuevos.</p><button class="b p">Guardar reglas</button></form><div style="display:grid;gap:18px;align-content:start"><form class="caja" id="f-general"><h2>Nombre de la biblioteca</h2><input id="g-n" name="nombre" required maxlength="60" aria-label="Nombre de la biblioteca" value="${esc(D.config.general?.nombre || 'Biblioteca Universitaria')}"><button class="b p">Guardar nombre</button></form><section class="caja"><h2>Datos de prueba</h2><p>Al borrar se quitan los libros, lectores y órdenes de prueba, junto con todo préstamo hecho con ellos.</p><div class="row"><button class="b d" data-a="m:demo:borrar">Borrar datos de prueba</button><button class="b" data-a="m:demo:restaurar">Restaurar</button></div></section></div></div>${window.BIBLIOTECA_LOCAL ? '' : `<section class="caja"><h2>Personal y roles</h2><p>El acceso se da con el botón Compartir de la página: <b>Editor</b> para bibliotecarios y <b>Colaborador</b> para estudiantes y docentes. Aquí llevas la lista del personal y su cargo.</p><label style="max-width:420px">Agregar persona<input id="pb" type="search" autocomplete="off" placeholder="Buscar por nombre"></label><div id="pr"></div><div id="pe"></div></section>`}`; },
    async pinta() {
      const P = arr(D.personal), ps = user && P.length ? await user.profiles(P.map(x => x.id)) : {};
      pon1('#pe', `<div class="li"><div><b>${esc(yo.name || 'Tú')}</b><br><span class="mute sm">Dueño de la página</span></div>${tag('ok', 'Administrador')}</div>` + P.map(x => `<div class="li"><div><b>${esc(ps[x.id]?.name || 'Persona del equipo')}</b><br><span class="mute sm">${esc(x.cargo)}${roles[x.id] === false ? ' · Falta compartirle la página como Editor' : ''}</span></div><div class="row">${tag(roles[x.id] === false ? 'am' : '', roles[x.id] === false ? 'Sin acceso' : 'Bibliotecario')}<button class="b s d" data-a="sinpersonal:${esc(x.id)}">Quitar</button></div></div>`).join(''));
      verRoles(P.map(x => x.id));
    }
  },
  mis: {
    marco: () => cab('Mis préstamos', '') + '<div id="mp"></div>',
    pinta() {
      const p = misPend(), a = D.mis.filter(o => o.estado === 'Prestado'), h = D.mis.filter(o => o.estado !== 'Prestado');
      const f = (t, x) => `<section class="caja"><h2>${t}</h2><div>${x}</div></section>`;
      pon1('#mp', !D.mio.estado ? `<div class="caja">${vacio('Aún no estás registrado', 'Regístrate para poder solicitar libros.', '<button class="b p" data-a="ir:registro">Registrarme</button>')}</div>` : `<div style="display:grid;gap:18px">` + f('En tus manos', a.map(o => `<div class="li" style="flex-wrap:wrap"><div style="flex:1 1 220px"><b>${esc(o.titulo)}</b><br><span class="mute sm">${esc(o.orden)} · Entregado el ${fh(o.entrega, o.entregaH)} · Devolver a más tardar el ${fch(o.limite)}</span></div>${plazo(o)}<button class="b s" data-a="m:recibo:${esc(o.orden)}">Comprobante</button></div>`).join('') || vacio('No tienes libros prestados', 'Explora el catálogo y solicita uno.', '<button class="b" data-a="ir:catalogo">Ver catálogo</button>')) + (p.length ? f('Solicitados', p.map(s => `<div class="li"><div><b>${esc(titB(s.libro))}</b><br><span class="mute sm">Pedido el ${fh(s.f, s.h)}. Pasa por la biblioteca a retirarlo.</span></div>${tagE('Solicitado')}<button class="b s d" data-a="cancela:${esc(s.sol)}">Cancelar</button></div>`).join('')) : '') + (h.length ? f('Historial', h.map(o => `<div class="li"><div><b>${esc(o.titulo)}</b><br><span class="mute sm">${esc(o.orden)} · ${o.devuelto ? 'Devuelto el ' + fh(o.devuelto, o.devueltoH) : esc(o.motivo || fch(o.pedido))}</span></div>${tagE(o.estado)}</div>`).join('')) : '') + '</div>');
    }
  },
  registro: {
    marco: () => cab('Mi registro', '') + '<div id="rg"></div>',
    pinta() {
      const l = D.mio, r = D.reg;
      if ($('#f-reg') && !l.estado && (!r || r.devuelto)) return;
      const datos = x => `<dl class="datos"><dt>Código</dt><dd>${esc(x.codigo)}</dd><dt>Nombre</dt><dd>${esc(x.nombres + ' ' + x.apellidos)}</dd><dt>Tipo</dt><dd>${esc(x.tipo)}</dd><dt>Carrera</dt><dd>${esc(x.carrera)}</dd><dt>Edad y sexo</dt><dd>${esc([x.edad, x.sexo].filter(Boolean).join(', ') || 'Sin registrar')}</dd><dt>Correo</dt><dd>${esc(x.correo)}</dd><dt>Teléfono</dt><dd>${esc(x.telefono)}</dd></dl>`;
      if (l.estado) return pon1('#rg', `<div class="caja" style="max-width:640px"><div class="row sp"><h2>${esc(nomL(l))}</h2>${tagE(l.estado)}</div>${datos(l)}<p>${l.estado === 'Activo' ? `Puedes tener hasta ${regla(l.tipo).max} libros durante ${regla(l.tipo).dias} días.` : 'Comunícate con la biblioteca para volver a solicitar libros.'}</p></div>`);
      if (r && !r.devuelto) return pon1('#rg', `<div class="caja" style="max-width:640px"><div class="row sp"><h2>Registro enviado</h2>${tagE('Pendiente')}</div><p>La biblioteca revisará tus datos. Cuando te aprueben podrás solicitar libros.</p>${datos(r)}</div>`);
      pon1('#rg', `<form class="caja" id="f-reg" style="max-width:720px"><h2>Regístrate para llevarte libros</h2>${r?.devuelto ? `<div class="aviso">La biblioteca pidió corregir tu registro: ${esc(r.devuelto)}</div>` : ''}${camposL(r || {})}<button class="b p">Enviar registro</button></form>`);
    }
  }
};

// Listas que administra el dueño: título, singular y cómo se cuenta su uso
const TAX = { materias: ['Materias', 'materia', 'libro', 'libros'], categorias: ['Categorías', 'categoría', 'libro', 'libros'], servicios: ['Servicios', 'servicio', 'registro', 'registros'], carreras: ['Carreras', 'carrera', 'registro', 'registros'] };
const usos = (k, id) => k === 'materias' || k === 'categorias' ? arr(D.libros).filter(b => b[k === 'materias' ? 'materia' : 'categoria'] === id).length : atenciones().filter(x => k === 'servicios' ? x.servicio === id : x.carrera === D.carreras[id]?.nombre).length;
const roles = {}; let rolP = '';
async function verRoles(ids) {
  const k = ids.join(); if (!user || !k || rolP === k) return; rolP = k;
  const r = await user.profiles(ids.slice(0, 32), { roles: true });
  for (const i of ids) if (r[i]?.roles) roles[i] = r[i].roles.includes('editor');
  if (S.v === 'configuracion') V.configuracion.pinta();
}
const lectorDe = c => arr(D.lectores).find(l => l.codigo === c.trim().toUpperCase());
const sigue = t => { const y = hoy().slice(0, 4), pre = t === 'Docente' ? 'DOC-' : 'EST-' + y + '-', n = Object.keys(D.codigos).filter(c => c.startsWith(pre)).map(c => +c.slice(pre.length) || 0); return pre + p4(Math.max(0, ...n) + 1); };
const camposL = x => `<div class="grid2"><label>Tipo<select id="l-tipo" name="tipo">${opc([['Estudiante', 'Estudiante'], ['Docente', 'Docente']], x.tipo || 'Estudiante')}</select></label><label>Código<input id="l-codigo" name="codigo" required maxlength="13" value="${esc(x.codigo || sigue(x.tipo))}"></label><label>Nombres<input id="l-nombres" name="nombres" required maxlength="60" autocomplete="given-name" value="${esc(x.nombres)}"></label><label>Apellidos<input id="l-apellidos" name="apellidos" required maxlength="60" autocomplete="family-name" value="${esc(x.apellidos)}"></label><label>Carrera<select id="l-carrera" name="carrera" required>${opcCar(x.carrera)}</select></label>${campo.edad('l-edad', x.edad)}${campo.sexo('l-sexo', x.sexo)}<label>Correo<input id="l-correo" name="correo" type="email" required maxlength="100" autocomplete="email" value="${esc(x.correo)}"></label><label>Teléfono<input id="l-telefono" name="telefono" type="tel" required maxlength="20" autocomplete="tel" value="${esc(x.telefono)}"></label></div><p class="mute sm">Formato del código: EST-2026-0001 para estudiantes, DOC-0001 para docentes.</p>`;
function validaL(v) {
  const x = { codigo: tx(v.codigo, 13).toUpperCase(), tipo: v.tipo === 'Docente' ? 'Docente' : 'Estudiante' };
  for (const k of ['nombres', 'apellidos', 'carrera', 'correo', 'telefono']) if (!(x[k] = tx(v[k], 100))) falla('Completa todos los campos.');
  x.edad = edadOk(v.edad); if (!(x.sexo = SEXO.find(s => s[0] === v.sexo)?.[0])) falla('Elige el sexo.');
  if (!(x.tipo === 'Docente' ? /^DOC-\d{4}$/ : /^EST-\d{4}-\d{4}$/).test(x.codigo)) falla(`El código de ${x.tipo.toLowerCase()} debe ser como ${x.tipo === 'Docente' ? 'DOC-0001' : 'EST-2026-0001'}.`);
  return x;
}
function reporte() {
  const { tipo, a, b } = S.rep, P = loans().filter(p => p.entrega && (!a || p.entrega >= a) && (!b || p.entrega <= b)), cu = (k) => { const m = {}; P.forEach(p => m[p[k]] = (m[p[k]] || 0) + 1); return Object.entries(m).sort((x, y) => y[1] - x[1]); };
  if (tipo === 'vencidos') return [['Orden', 'Código', 'Lector', 'Teléfono', 'Libro', 'Entregado', 'Hora', 'Límite', 'Días de atraso'], P.filter(p => est(p) === 'Vencido').sort((x, y) => x.limite < y.limite ? -1 : 1).map(p => { const l = D.lectores[p.lector]; return [p.orden, l?.codigo, nomL(l), l?.telefono, titB(p.libro), p.entrega, p.entregaH, p.limite, dif(p.limite, hoy())]; })];
  if (tipo === 'prestamos') return [['Orden', 'Código', 'Lector', 'Carrera', 'Libro', 'Servicio', 'Fecha de entrega', 'Hora de entrega', 'Límite', 'Fecha de devolución', 'Hora de devolución', 'Estado'], P.sort(nuevo).map(p => { const l = D.lectores[p.lector]; return [p.orden, l?.codigo, nomL(l), l?.carrera, titB(p.libro), serP(p), p.entrega, p.entregaH, p.limite, p.devuelto, p.devueltoH, est(p)]; })];
  if (tipo === 'libros') return [['Código', 'Título', 'Autor', 'Materia', 'Préstamos'], cu('libro').map(([k, n]) => [k, titB(k), D.libros[k]?.autor, nomM(D.libros[k]?.materia), n])];
  if (tipo === 'lectores') return [['Código', 'Lector', 'Tipo', 'Carrera', 'Préstamos'], cu('lector').map(([k, n]) => { const l = D.lectores[k]; return [l?.codigo, nomL(l), l?.tipo, l?.carrera, n]; })];
  if (['servicios', 'carreras', 'asistencia'].includes(tipo)) {
    const T = atenciones().filter(x => (!a || x.f >= a) && (!b || x.f <= b));
    if (tipo === 'asistencia') return [['Fecha', 'Hora', 'Nombre completo', 'Tipo de participante', 'Carnet', 'Edad', 'Sexo', 'Tipo de servicio', 'Título del libro', 'Carrera'], T.map(x => [x.f, x.h, x.nombre, x.tipo, x.carnet, x.edad, x.sexo, nomS(x.servicio), x.titulo, x.carrera])];
    const g = {}; for (const x of T) { const k = tipo === 'servicios' ? nomS(x.servicio) : tx(x.carrera), z = g[k] ||= [0, 0, 0, 0, 0]; z[0]++; z[x.tipo === 'Docente' ? 2 : 1]++; z[x.sexo === 'Femenino' ? 3 : 4]++; }
    return [[tipo === 'servicios' ? 'Servicio' : 'Carrera', 'Total', 'Estudiantes', 'Docentes', 'Femenino', 'Masculino'], Object.entries(g).sort((x, y) => y[1][0] - x[1][0]).map(([k, z]) => [k, ...z])];
  }
  return [['Código', 'Título', 'ISBN', 'Materia', 'Categoría', 'Ubicación', 'Total', 'Prestados', 'Dañados', 'Perdidos', 'Disponibles', 'Estado'], arr(D.libros).sort((x, y) => x.id < y.id ? -1 : 1).map(l => [l.id, l.titulo, l.isbn, nomM(l.materia), nomC(l.categoria), l.estante + '-' + l.nivel, l.stock, l.prest, l.dan, l.perd, disp(l), estB(l)[1]])];
}

// Ventanas
const ordenDe = o => { const p = D.prestamos[o]; if (esStaff() && p) return { ...p, titulo: titB(p.libro), servicio: serP(p), l: D.lectores[p.lector] }; const m = D.mis.find(x => x.orden === o); return m && { ...m, l: D.mio }; };
const M = {
  libro: { vivo: true, h(id) {
    const b = D.libros[id]; if (!b) return ['Libro', vacio('Este libro ya no está', 'Fue retirado del catálogo.')];
    const mv = (D.movimientos[id]?.items || []).slice().reverse(), ya = misPend().some(s => s.libro === id);
    const x = D.mio.estado ? bloqueo(D.mio, { id, ...b }, D.mis) : D.reg && !D.reg.devuelto ? 'Tu registro está pendiente de aprobación.' : '';
    return [b.titulo, `<div style="display:grid;grid-template-columns:minmax(90px,170px) 1fr;gap:18px">${port(b)}<dl class="datos" style="align-content:start"><dt>Código</dt><dd>${esc(id)}</dd><dt>Autor</dt><dd>${esc(b.autor)}</dd><dt>Editorial</dt><dd>${esc(b.editorial)}, ${esc(b.anio)}</dd><dt>ISBN</dt><dd>${esc(b.isbn)}</dd><dt>Materia</dt><dd>${esc(nomM(b.materia))}</dd><dt>Categoría</dt><dd>${esc(nomC(b.categoria))}</dd><dt>Ubicación</dt><dd>Estante ${esc(b.estante)}, nivel ${esc(b.nivel)}</dd><dt>Ejemplares</dt><dd>${disp(b)} de ${b.stock} ${tag(...estB(b))}</dd></dl></div>` + (esStaff() ? `<div class="row"><button class="b p" data-a="prestaeste:${esc(id)}" ${disp(b) > 0 ? '' : 'disabled'}>Prestar</button><button class="b" data-a="m:mover:${esc(id)}">Mover stock</button><button class="b" data-a="m:editar:${esc(id)}">Editar</button><button class="b d" data-a="m:borraLibro:${esc(id)}">Eliminar</button></div><h3>Historial de movimientos</h3><div class="scroll" style="max-height:300px;overflow-y:auto"><table class="stack"><thead><tr><th>Fecha</th><th>Tipo</th><th class="r">Cant.</th><th>Motivo</th><th>Responsable</th></tr></thead><tbody>${mv.map(m => `<tr><td>${fh(m.f, m.h)}</td><td>${esc(m.tipo)}</td><td class="r num">${esc(m.n)}</td><td>${esc(m.motivo)}</td><td>${esc(m.por ? nombres[m.por] || 'Personal' : 'Datos de prueba')}</td></tr>`).join('')}</tbody></table></div>` : ya ? '<div class="aviso ok">Ya lo solicitaste. Pasa por la biblioteca a retirarlo.</div>' : x ? `<div class="aviso mal">${esc(x)}</div>` : !D.mio.estado ? '<div class="aviso">Regístrate para poder llevarte este libro.</div><button class="b p" data-a="ir:registro">Registrarme</button>' : `<button class="b p" data-a="m:solicita:${esc(id)}">Solicitar este libro</button>`)];
  } },
  editar: { h(id) {
    const n = id === 'nuevo', b = D.libros[id] || {}, c = (k, t, e = '') => `<label>${t}<input id="b-${k}" name="${k}" value="${esc(b[k])}" required maxlength="140" ${e}></label>`;
    return [n ? 'Agregar libro' : 'Editar libro', `<form id="f-libro" data-id="${esc(id)}" class="mb" style="padding:0"><div class="grid2">${c('titulo', 'Título')}${c('autor', 'Autor')}${c('isbn', 'ISBN')}${c('editorial', 'Editorial')}${c('anio', 'Año', 'type="number" min="1450" max="2100"')}<label>Materia<select id="b-materia" name="materia" required>${opc(lista(D.materias), b.materia, 'Elige')}</select></label><label>Categoría<select id="b-categoria" name="categoria" required>${opc(lista(D.categorias), b.categoria, 'Elige')}</select></label>${c('estante', 'Estante')}${c('nivel', 'Nivel', 'type="number" min="1" max="20"')}${n ? '<label>Stock total<input id="b-stock" name="stock" type="number" min="0" max="9999" required value="1"></label>' : ''}<label>Stock mínimo<input id="b-min" name="min" type="number" min="0" max="999" required value="${b.min ?? 1}"></label></div>${n ? '' : '<p class="mute sm">El stock total se cambia con «Mover stock» para que quede en el historial.</p>'}<button class="b p">${n ? 'Agregar al catálogo' : 'Guardar cambios'}</button></form>`];
  } },
  mover: { h(id) { const b = D.libros[id]; return ['Mover stock', `<p><b>${esc(b.titulo)}</b><br><span class="mute">Total ${b.stock} · Prestados ${b.prest} · Dañados ${b.dan} · Perdidos ${b.perd} · Disponibles ${disp(b)}</span></p><form id="f-mover" data-id="${esc(id)}" class="mb" style="padding:0"><div class="grid2"><label>Movimiento<select id="mv-t" name="tipo">${opc([['Entrada', 'Entrada de ejemplares'], ['Salida', 'Salida o descarte'], ['Daño', 'Registrar daño'], ['Reparado', 'Dañado ya reparado'], ['Pérdida', 'Registrar pérdida'], ['Recuperado', 'Perdido ya recuperado'], ['Ajuste', 'Ajustar total a…']], 'Entrada')}</select></label><label>Cantidad<input id="mv-n" name="n" type="number" min="0" max="9999" required value="1"></label></div><label>Motivo<input id="mv-m" name="motivo" required maxlength="120" placeholder="Compra, donación, conteo físico…"></label><button class="b p">Registrar movimiento</button></form>`]; } },
  lector: { h(a) { const id = a.startsWith('nuevo') ? '' : a, c = a.slice(6).toUpperCase(), x = D.lectores[id] || (/^(EST-\d{4}|DOC)-\d{4}$/.test(c) ? { codigo: c, tipo: c[0] === 'D' ? 'Docente' : 'Estudiante' } : {}); return [id ? 'Editar lector' : 'Registrar lector', `<form id="f-lector" data-id="${esc(id)}" class="mb" style="padding:0">${camposL(x)}<button class="b p">${id ? 'Guardar cambios' : 'Registrar'}</button></form>`, () => { if (id) $('#l-codigo').readOnly = $('#l-tipo').disabled = true; }]; } },
  aprobar: { h(id) {
    const r = D.registros[id]; if (!r || D.lectores[id]) return ['Registro', vacio('Ya fue atendido', '')];
    const m = lectorDe(tx(r.codigo));
    return ['Revisar registro', `${m && !m.cuenta ? `<div class="aviso">El código ${esc(m.codigo)} ya es de <b>${esc(nomL(m))}</b>. Si es la misma persona, vincula su cuenta para que vea sus préstamos. Si no, asígnale otro código.</div>` : m ? `<div class="aviso mal">El código ${esc(m.codigo)} ya pertenece a ${esc(nomL(m))}. Asígnale otro o devuélvelo para corregir.</div>` : ''}<form id="f-aprobar" data-id="${esc(id)}" class="mb" style="padding:0">${camposL(Object.fromEntries(Object.entries(r).map(([k, v]) => [k, tx(v)])))}<div class="row"><button class="b p">Aprobar registro</button>${m && !m.cuenta ? `<button type="button" class="b" data-a="vincula:${esc(id)} ${esc(m.id)}">Vincular a ${esc(m.codigo)}</button>` : ''}</div></form><form id="f-corrige" data-id="${esc(id)}" class="row" style="border-top:1px solid var(--line);padding-top:16px"><input id="cr-m" name="motivo" required maxlength="160" style="flex:1 1 220px;width:auto" placeholder="Qué debe corregir" aria-label="Qué debe corregir"><button class="b d">Devolver para corregir</button></form>`];
  } },
  ficha: { vivo: true, h(id) {
    const l = D.lectores[id]; if (!l) return ['Ficha', vacio('Este lector ya no existe', '')];
    const h = deL(id).sort(nuevo);
    return [nomL(l), `<div class="row">${tagE(l.estado)}<span>${esc(l.codigo)} · ${esc(l.tipo)}</span></div><dl class="datos"><dt>Carrera</dt><dd>${esc(l.carrera)}</dd><dt>Edad y sexo</dt><dd>${esc([l.edad, l.sexo].filter(Boolean).join(', ') || 'Sin registrar')}</dd><dt>Correo</dt><dd>${esc(l.correo)}</dd><dt>Teléfono</dt><dd>${esc(l.telefono)}</dd><dt>Registrado</dt><dd>${fh(l.alta, l.altaH)}</dd></dl><div class="row">${l.estado !== 'Activo' ? `<button class="b p" data-a="estado:${esc(id)}:Activo">${l.estado === 'Pendiente' ? 'Aprobar' : 'Reactivar'}</button>` : `<button class="b p" data-a="prestaa:${esc(l.codigo)}">Prestar un libro</button><button class="b d" data-a="estado:${esc(id)}:Suspendido">Suspender</button>`}<button class="b" data-a="m:lector:${esc(id)}">Editar</button>${h.length ? '' : `<button class="b d" data-a="m:borraLector:${esc(id)}">Eliminar</button>`}</div><h3>Historial de préstamos</h3>${h.length ? tablaP(h, false) : vacio('Sin préstamos', 'Todavía no se ha llevado ningún libro.')}`];
  } },
  devolver: { h(o) { const p = D.prestamos[o]; return ['Registrar devolución', `<p><b>${esc(titB(p.libro))}</b><br><span class="mute">${esc(nomL(D.lectores[p.lector]))} · ${esc(o)}</span></p><div>${plazo(p)}</div><form id="f-devolver" data-id="${esc(o)}" class="mb" style="padding:0"><label>Estado del libro<select id="dv-c" name="cond">${opc([['Bueno', 'Bueno: vuelve al estante'], ['Dañado', 'Dañado: no estará disponible'], ['Perdido', 'Perdido: no estará disponible']], 'Bueno')}</select></label><label>Observación (opcional)<input id="dv-n" name="nota" maxlength="120"></label><button class="b p">Confirmar devolución</button></form>`]; } },
  rechazar: { h: a => ['Rechazar solicitud', `<form id="f-rechazar" data-id="${esc(a)}" class="mb" style="padding:0"><label>Motivo<input id="rz-m" name="motivo" required maxlength="140" placeholder="El lector verá este motivo"></label><button class="b p">Rechazar solicitud</button></form>`] },
  recibo: { h(o) { const p = ordenDe(o); return ['Comprobante de préstamo', !p ? vacio('Orden no encontrada', '') : `<div class="recibo"><h3>${esc(D.config.general?.nombre || 'Biblioteca Universitaria')}</h3><b class="num" style="font:700 28px var(--slab)">${esc(p.orden)}</b><dl><dt>Lector</dt><dd>${esc(nomL(p.l))}</dd><dt>Código</dt><dd>${esc(p.l?.codigo)}</dd><dt>Libro</dt><dd>${esc(p.titulo)} (${esc(p.libro)})</dd><dt>Servicio</dt><dd>${esc(p.servicio)}</dd><dt>Entregado</dt><dd>${fh(p.entrega, p.entregaH)}</dd><dt>Fecha límite</dt><dd>${fch(p.limite)}</dd></dl></div>${descargas ? `<button class="b p" data-a="pdf:${esc(o)}">Descargar PDF para imprimir</button>` : ''}`]; } },
  renombrar: { h(a) { const [k, id] = a.split(' '); return ['Editar nombre', `<form id="f-renombrar" data-id="${esc(a)}" class="mb" style="padding:0"><label>Nombre<input id="rn" name="nombre" required maxlength="90" value="${esc(D[k][id]?.nombre)}"></label>${k === 'servicios' ? `<label>¿Presta un libro?<select id="rn-m" name="modo">${opc([['', 'No, solo se registra'], ['casa', 'Sí, a domicilio'], ['sala', 'Sí, para usar en sala']], modo(D[k][id]))}</select></label>` : ''}<button class="b p">Guardar</button></form>`]; } },
  borraTax: { h(a) { const [k, id] = a.split(' '), u = usos(k, id), n = esc(D[k][id]?.nombre); return ['Eliminar', u && k !== 'carreras' ? `<div class="aviso mal">No se puede eliminar «${n}» porque tiene ${plural(u, TAX[k][2], TAX[k][3])} en uso.</div>` : si(`¿Eliminar «${n}»?${u ? ' Los registros que ya la usan la conservan.' : ''}`, 'delTax:' + a, 'Eliminar')]; } },
  entregar: { h(a) { const s = partes(a), l = D.lectores[s.lector] || {}; return ['Entregar libro', `<p><b>${esc(titB(s.libro))}</b><br><span class="mute">${esc(nomL(l))} · ${esc(l.codigo)}</span></p><form id="f-entregar" data-id="${esc(a)}" class="mb" style="padding:0">${campo.servicio('en-s', s.servicio, conLibro())}<div class="grid2">${campo.edad('en-e', s.edad || l.edad)}${campo.sexo('en-x', s.sexo || l.sexo)}</div><button class="b p">Confirmar préstamo</button></form>`]; } },
  solicita: { h: id => ['Solicitar libro', `<p><b>${esc(titB(id))}</b></p><form id="f-solicita" data-id="${esc(id)}" class="mb" style="padding:0">${campo.servicio('so-s', '', conLibro())}<div class="grid2">${campo.edad('so-e', D.mio.edad)}${campo.sexo('so-x', D.mio.sexo)}</div><button class="b p">Enviar solicitud</button></form>`] },
  borraAt: { h: a => ['Eliminar registro', si('¿Eliminar este registro de servicio? No se puede deshacer.', 'delAt:' + a, 'Eliminar registro')] },
  borraLibro: { h(id) { const b = D.libros[id], n = loans().filter(p => p.libro === id && ['Prestado', 'Solicitado'].includes(p.estado)).length; return ['Eliminar libro', n ? `<div class="aviso mal">No se puede eliminar «${esc(b.titulo)}»: tiene ${plural(n, 'préstamo o solicitud activa', 'préstamos o solicitudes activas')}.</div>` : si(`¿Eliminar «${esc(b.titulo)}» y su historial de inventario?`, 'delLibro:' + id, 'Eliminar libro')]; } },
  borraLector: { h: id => ['Eliminar lector', si(`¿Eliminar a ${esc(nomL(D.lectores[id]))}?`, 'delLector:' + id, 'Eliminar lector')] },
  demo: { h: a => [a === 'borrar' ? 'Borrar datos de prueba' : 'Restaurar datos de prueba', si(a === 'borrar' ? 'Se eliminarán los libros, lectores, órdenes y registros de servicios de prueba, y también los préstamos que hayas hecho con ellos. Lo que registraste aparte se conserva.' : 'Los datos de prueba volverán a su estado inicial con fechas a partir de hoy. Se perderán los cambios que les hayas hecho.', 'demo:' + a, a === 'borrar' ? 'Sí, borrar' : 'Sí, restaurar') + '<p id="prog" class="mute" role="status"></p>'] },
  menu: { h: () => ['Más secciones', `<div id="mas" style="display:grid">${secciones().slice(4).map(([k, t, n]) => `<button data-a="ir:${k}">${ico(k)}${t}${n ? ` ${tag('am', n)}` : ''}</button>`).join('')}${staff ? `<button data-a="modo">${ico('registro')}Ver como lector</button>` : ''}</div>`] }
};
const si = (t, a, b) => `<p>${t}</p><div class="row"><button class="b p" data-a="${esc(a)}">${b}</button><button class="b" data-a="cierra">Cancelar</button></div>`;
function abre(n, a, re) {
  const m = $('#modal'), [t, h, f] = M[n].h(a), html = `<div class="mh"><h2 id="mt">${esc(t)}</h2><button data-a="cierra" aria-label="Cerrar">×</button></div><div class="mb">${h}</div>`;
  if (re && m._h === html) return; m._h = html; m.innerHTML = html; modalAct = { n, a }; if (!m.open) m.showModal(); if (!re) m.scrollTop = 0; f?.();
  if (n === 'libro' && esStaff()) resuelve(a);
}
async function resuelve(id) {
  const ids = [...new Set((D.movimientos[id]?.items || []).map(m => m.por).filter(x => x && !nombres[x]))]; if (!user || !ids.length) return;
  const p = await user.profiles(ids); let c = 0; for (const i of ids) if (p[i]?.name) { nombres[i] = p[i].name; c = 1; } if (c) pinta();
}
const cierra = () => { modalAct = null; if ($('#modal').open) $('#modal').close(); };
$('#modal').addEventListener('close', () => { modalAct = null; });
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') cierra(); });

// Acciones de los botones
const partes = a => { const [x, y] = a.split(' '); return y ? { lector: x, sol: y, ...['libro', 'servicio', 'edad', 'sexo'].reduce((o, k) => ({ ...o, [k]: tx(D.solicitudes[x]?.items?.[y]?.[k]) }), {}) } : { orden: x, lector: D.prestamos[x]?.lector, libro: D.prestamos[x]?.libro, servicio: D.prestamos[x]?.servicio || '' }; };
const A = {
  ir(v) { cierra(); ir(v); }, mas() { abre('menu'); }, cierra, m(a) { const i = a.indexOf(':'); abre(a.slice(0, i), a.slice(i + 1)); },
  modo() { S.lector = !S.lector; cierra(); ir(S.lector ? 'catalogo' : 'panel'); },
  pre(t) { S.pre.tab = t; S.pre.n = 60; if (S.v !== 'prestamos') ir('prestamos'); else pinta(); if (t) $('#pt')?.scrollIntoView({ block: 'nearest' }); },
  masp() { S.pre.n += 60; pinta(); }, inv(f) { S.inv.f = f; ir('inventario'); },
  limpia() { Object.assign(S.cat, { q: '', mat: '', categ: '', disp: '' }); ir('catalogo'); },
  elige(c) { S.mos.cod = $('#mc').value = c; pinta(); }, libro(id) { S.mos.libro = S.mos.libro === id ? '' : id; pinta(); },
  prestaeste(id) { cierra(); S.mos.libro = id; S.mos.q = D.libros[id].titulo; ir('prestamos'); $('#mc').focus(); }, prestaa(c) { cierra(); S.mos.cod = c; ir('prestamos'); $('#mq').focus(); },
  async presta() { const m = S.mos, p = await prestar({ lector: lectorDe(m.cod).id, libro: m.libro, servicio: m.ser, edad: m.edad, sexo: m.sexo }); limpiaMos(); D.prestamos[p.orden] ||= p; ir('prestamos'); toast('Préstamo registrado: ' + p.orden); abre('recibo', p.orden); },
  async sirve() { const m = S.mos, l = lectorDe(m.cod); await atiende({ ...validaS({ nombre: nomL(l), tipo: l.tipo, carnet: l.codigo, carrera: l.carrera, edad: m.edad, sexo: m.sexo, servicio: m.ser, titulo: D.libros[m.libro]?.titulo || m.q }), por: yo.id, ...(l.demo ? { demo: true } : {}) }); limpiaMos(); ir('prestamos'); toast('Servicio registrado'); },
  async renovar(o) { const p = await renovar(o); toast('Renovado hasta el ' + fch(p.limite)); },
  async estado(a) { const [id, e] = a.split(':'); await cambia('lectores/' + id, { estado: e }); toast({ Activo: 'Lector activo', Suspendido: 'Lector suspendido' }[e]); },
  async vincula(a) {
    const [u, k] = a.split(' '); await turno(async () => {
      const l = await lee('lectores/' + k); if (!l) falla('Ese lector ya no existe.');
      const n = { ...l, cuenta: true }; if (n.estado === 'Pendiente') n.estado = 'Activo';
      await pon('lectores/' + u, n); D.lectores[u] = n;
      for (const o of Object.keys(await busca('prestamos', 'lector', k))) await cambia('prestamos/' + o, { lector: u });
      await espejo(u); await quita('lectores/' + k);
    }); cierra(); toast('Cuenta vinculada');
  },
  async delTax(a) { const [k, id] = a.split(' '); if (k !== 'carreras' && usos(k, id)) falla('Está en uso.'); await quita(k + '/' + id); cierra(); toast('Eliminada'); },
  mass() { S.ser.n += 60; pinta(); },
  async delAt(a) {
    const [doc, id] = a.split(' '); await turno(async () => {
      const d = await lee(doc); if (!d) return;
      if (Array.isArray(d.items)) { const n = d.items.filter(x => x.id !== id); await (n.length ? pon(doc, { ...d, items: n }) : quita(doc)); }
      else { const n = { ...d.items }; delete n[id]; await pon(doc, { ...d, items: n }); }
    }); cierra(); toast('Registro eliminado');
  },
  async delLibro(id) { await turno(async () => { if (Object.values(await busca('prestamos', 'libro', id)).some(p => ['Prestado', 'Solicitado'].includes(p.estado))) falla('Tiene préstamos o solicitudes activas.'); await quita('libros/' + id); await quita('movimientos/' + id); }); cierra(); toast('Libro eliminado'); },
  async delLector(id) { const l = D.lectores[id]; if (Object.keys(await busca('prestamos', 'lector', id)).length) falla('Tiene préstamos en su historial. Suspéndelo en lugar de eliminarlo.'); await quita('lectores/' + id); await quita('codigos/' + l.codigo); if (l.cuenta) await quita('registros/' + id); cierra(); toast('Lector eliminado'); },
  async cancela(s) { await guardaSol(Object.fromEntries(misPend().filter(x => x.sol !== s).map(({ sol, ...i }) => [sol, i]))); toast('Solicitud cancelada'); },
  async csv() { const [h, r] = reporte(), c = v => { let s = String(v ?? ''); if (typeof v !== 'number' && /^[=+\-@\t]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; }; await descargas.save({ filename: `reporte-${S.rep.tipo}-${hoy()}.csv`, data: '\ufeff' + [h, ...r].map(f => f.map(c).join(',')).join('\r\n') }); toast('Reporte guardado'); },
  async pdf(o) {
    if (!window.jspdf) await new Promise((r, x) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'; s.onload = r; s.onerror = () => x(new Aviso('No se pudo preparar el PDF. Inténtalo de nuevo.')); document.head.append(s); });
    const p = ordenDe(o), d = new jspdf.jsPDF({ unit: 'mm', format: 'a5' }); let y = 20;
    d.setFillColor(122, 31, 47); d.rect(0, 0, 148, 30, 'F'); d.setTextColor(255); d.setFont('helvetica', 'bold'); d.setFontSize(15); d.text(d.splitTextToSize(D.config.general?.nombre || 'Biblioteca Universitaria', 125)[0], 12, 14); d.setFontSize(11); d.setFont('helvetica', 'normal'); d.text('Comprobante de préstamo', 12, 22);
    d.setTextColor(40, 20, 25); d.setFont('helvetica', 'bold'); d.setFontSize(20); d.text(p.orden, 12, y = 44); y += 12;
    for (const [k, v] of [['Lector', nomL(p.l)], ['Código', p.l?.codigo], ['Carrera', p.l?.carrera], ['Libro', p.titulo], ['Código del libro', p.libro], ['Servicio', p.servicio], ['Fecha y hora de entrega', fh(p.entrega, p.entregaH)], ['Fecha límite', fch(p.limite)]]) { d.setFontSize(11); d.setFont('helvetica', 'normal'); d.text(k, 12, y); d.setFont('helvetica', 'bold'); const t = d.splitTextToSize(String(v ?? ''), 76); d.text(t, 60, y); y += 6 * t.length + 4; }
    y += 24; d.line(12, y, 62, y); d.line(84, y, 134, y); d.setFont('helvetica', 'normal'); d.setFontSize(10); d.text('Firma del lector', 12, y + 5); d.text('Firma de la biblioteca', 84, y + 5);
    await descargas.save({ filename: p.orden + '.pdf', data: d.output('blob') }); toast('Comprobante guardado');
  },
  async conpersonal(id) { await pon('personal/' + id, { cargo: 'Bibliotecario', desde: hoy() }); $('#pb').value = ''; pon1('#pr', ''); toast('Agregado. Recuerda compartirle la página como Editor.'); },
  async sinpersonal(id) { await quita('personal/' + id); toast('Quitado de la lista. Retira también su acceso en Compartir.'); },
  async demo(a) {
    const P = t => { const e = $('#prog'); if (e) e.textContent = t; }, lote = async (l, f, t) => { let n = 0; const it = l[Symbol.iterator](); await Promise.all([...Array(4)].map(async () => { for (const x of it) { await f(x); P(`${t} ${++n} de ${l.length}`); } })); };
    await turno(async () => {
      const tocados = new Set(), lect = new Set(), viejos = ['prestamos', 'movimientos', 'libros', 'codigos', 'lectores'].flatMap(c => Object.entries(D[c]).filter(([, d]) => d.demo).map(([id, d]) => { if (c === 'prestamos') { tocados.add(d.libro); if (D.lectores[d.lector]?.cuenta) lect.add(d.lector); } return c + '/' + id; }));
      const idsL = [...tocados].filter(i => D.libros[i] && !D.libros[i].demo);
      await lote(viejos, quita, 'Borrando');
      for (const [k, d] of Object.entries(D.atenciones)) if ((d.items || []).some(x => x.demo)) { const n = d.items.filter(x => !x.demo); await (n.length ? pon('atenciones/' + k, { items: n }) : quita('atenciones/' + k)); }
      for (const i of idsL) await recuenta(i);
      for (const k of lect) if (!D.lectores[k]?.demo) await espejo(k);
      if (a === 'restaurar') {
        const s = crearSemilla(hoy()), hay = r => { const [c, id] = r.split('/'); return D[c]?.[id] && !viejos.includes(r); };
        const malos = new Set(s.filter(([r]) => /^(libros|lectores)/.test(r) && hay(r)).map(([r]) => r.split('/')[1]));
        await lote(s.filter(([r, d]) => !/^(contadores|atenciones)/.test(r) && !hay(r) && !malos.has(d.libro) && !malos.has(d.lector) && !malos.has(r.split('/')[1])), ([r, d]) => pon(r, d), 'Cargando');
        for (const [r, d] of s.filter(([r]) => r.startsWith('atenciones'))) { const v = await lee(r); await pon(r, { items: [...v?.items || [], ...d.items] }); }
        const c = await lee('contadores/ops') || {}, n = s.at(-1)[1], m = {}; for (const k in n) m[k] = Math.max(n[k], c[k] || 0); await pon('contadores/ops', { ...c, ...m });
      }
    }); cierra(); toast(a === 'borrar' ? 'Datos de prueba borrados' : 'Datos de prueba restaurados');
  }
};
const limpiaMos = () => { S.mos = { cod: '', q: '', libro: '', ser: '', edad: '', sexo: '', para: '' }; };
const guardaSol = i => pon('solicitudes/' + yo.id, { items: i });

// Formularios
const F = {
  async 'f-reg'(v) {
    if (!yo.id) falla('Inicia sesión en Claude para registrarte.');
    const x = validaL(v); if (D.codigos[x.codigo] && !confirmaCodigo(x.codigo)) return;
    await pon('registros/' + yo.id, { ...x, enviado: hoy(), enviadoH: hora() }); toast('Registro enviado. La biblioteca lo revisará.');
  },
  async 'f-lector'(v, f) {
    const id = f.dataset.id;
    if (id) { const l = D.lectores[id], x = validaL({ ...v, codigo: l.codigo, tipo: l.tipo }); await cambia('lectores/' + id, x); cierra(); return toast('Cambios guardados'); }
    const x = validaL(v); await turno(async () => { if (await lee('codigos/' + x.codigo)) falla(`El código ${x.codigo} ya está registrado.`); await pon('lectores/' + x.codigo, { ...x, estado: 'Activo', alta: hoy(), altaH: hora(), cuenta: false }); await pon('codigos/' + x.codigo, { t: 1 }); });
    cierra(); toast('Lector registrado y activo'); if (S.v === 'prestamos') { S.mos.cod = $('#mc').value = x.codigo; pinta(); }
  },
  async 'f-aprobar'(v, f) {
    const id = f.dataset.id, x = validaL(v);
    await turno(async () => { if (await lee('lectores/' + id)) falla('Este registro ya fue atendido.'); if (await lee('codigos/' + x.codigo)) falla(`El código ${x.codigo} ya está registrado.`); await pon('lectores/' + id, { ...x, estado: 'Activo', alta: hoy(), altaH: hora(), cuenta: true }); await pon('codigos/' + x.codigo, { t: 1 }); });
    cierra(); toast('Registro aprobado');
  },
  async 'f-corrige'(v, f) { await cambia('registros/' + f.dataset.id, { devuelto: tx(v.motivo, 160) }); cierra(); toast('Devuelto para corregir'); },
  async 'f-libro'(v, f) {
    const id = f.dataset.id, x = {}; for (const k of ['titulo', 'autor', 'isbn', 'editorial', 'materia', 'categoria', 'estante']) if (!(x[k] = tx(v[k], 140))) falla('Completa todos los campos.');
    x.anio = entero(v.anio); x.nivel = entero(v.nivel); x.min = entero(v.min);
    if (id !== 'nuevo') { await cambia('libros/' + id, x); cierra(); return toast('Libro actualizado'); }
    const n = await turno(async () => { let k = Math.max(0, ...Object.keys(D.libros).map(i => +i.slice(4) || 0)) + 1; while (await lee('libros/LIB-' + p4(k))) k++; const i = 'LIB-' + p4(k), s = entero(v.stock); await pon('libros/' + i, { ...x, stock: s, prest: 0, dan: 0, perd: 0, veces: 0 }); await anota(i, { tipo: 'Entrada', n: s, motivo: 'Alta en el catálogo' }); return i; });
    cierra(); toast('Libro agregado: ' + n);
  },
  async 'f-mover'(v, f) { const n = entero(v.n); if (!n && v.tipo !== 'Ajuste') falla('La cantidad debe ser mayor que cero.'); await mover(f.dataset.id, v.tipo, n, tx(v.motivo)); cierra(); toast('Movimiento registrado'); },
  async 'f-devolver'(v, f) { await devolver(f.dataset.id, v.cond, tx(v.nota)); cierra(); toast(v.cond === 'Bueno' ? 'Devuelto. El ejemplar está disponible.' : 'Devuelto como ' + v.cond.toLowerCase() + '.'); },
  async 'f-rechazar'(v, f) { await rechazar(partes(f.dataset.id), tx(v.motivo, 140)); cierra(); toast('Solicitud rechazada'); },
  ...Object.fromEntries(['materias', 'categorias', 'servicios', 'carreras'].map(k => ['f-' + k, v => alta(k, v.nombre)])),
  async 'f-entregar'(v, f) { const p = await prestar({ ...partes(f.dataset.id), servicio: v.servicio, edad: v.edad, sexo: v.sexo }); D.prestamos[p.orden] = p; pinta(); toast('Libro entregado: ' + p.orden); abre('recibo', p.orden); },
  async 'f-solicita'(v, f) {
    const id = f.dataset.id, l = D.mio, p = misPend(), m = bloqueo(l.estado ? l : null, { id, ...D.libros[id] }, D.mis); if (m) falla(m);
    if (!modo(D.servicios[v.servicio])) falla('Elige el tipo de servicio.');
    if (p.some(s => s.libro === id)) falla('Ya solicitaste este libro.');
    if (p.length + D.mis.filter(o => o.estado === 'Prestado').length >= regla(l.tipo).max) falla('Con tus solicitudes pendientes ya llegas a tu límite de libros.');
    await guardaSol({ ...Object.fromEntries(p.map(({ sol, ...i }) => [sol, i])), ['s' + idNuevo()]: { libro: id, f: hoy(), h: hora(), servicio: v.servicio, edad: edadOk(v.edad), sexo: v.sexo } }); cierra(); toast('Solicitud enviada. Pasa por la biblioteca a retirarlo.');
  },
  async 'f-serv'(v, f) {
    const l = lectorDe(v.carnet), md = modo(D.servicios[v.servicio]), b = arr(D.libros).find(z => norm(z.titulo) === norm(v.titulo));
    if (md === 'casa' && !l) falla('Para llevarse un libro la persona debe estar registrada como lector.');
    const x = { ...validaS(v), por: yo.id, ...(l?.demo ? { demo: true } : {}) };
    if (md && l && (b || md === 'casa')) { S.mos = { cod: l.codigo, q: b?.titulo || x.titulo, libro: b?.id || '', ser: v.servicio, edad: String(x.edad), sexo: x.sexo, para: l.id }; ir('prestamos'); return toast('Este servicio lleva libro. Confirma aquí el préstamo.'); }
    await atiende(x); f.reset(); toast('Servicio registrado');
  },
  async 'f-uso'(v, f) {
    if (!yo.id) falla('Inicia sesión en Claude para registrarte.');
    if (modo(D.servicios[v.servicio]) === 'casa') falla('Para llevarte un libro, solicítalo desde el catálogo.');
    if (Object.keys(D.uso).length >= 700) falla('Llegaste al máximo de registros. Pide a la biblioteca que elimine los antiguos.');
    const { id, ...x } = validaS(v); await pon('usos/' + yo.id, { items: { ...D.uso, [id]: x } }); f.reset(); toast('Registro guardado. ¡Gracias!');
  },
  async 'f-renombrar'(v, f) { const [k, id] = f.dataset.id.split(' '), n = unico(k, v.nombre, id); await cambia(k + '/' + id, { nombre: n, ...(k === 'servicios' ? { modo: v.modo } : {}) }); cierra(); toast('Nombre actualizado'); },
  async 'f-reglas'(v) { const r = {}; for (const t of ['Estudiante', 'Docente']) r[t] = { dias: entero(v[t + '.dias']), max: entero(v[t + '.max']), renov: entero(v[t + '.renov']) }; await pon('config/reglas', r); toast('Reglas guardadas'); },
  async 'f-general'(v) { await pon('config/general', { nombre: tx(v.nombre, 60) || falla('Escribe un nombre.') }); toast('Nombre guardado'); }
};
const edadOk = v => { const n = Number(v); return Number.isInteger(n) && n > 0 && n <= 120 ? n : falla('Escribe una edad válida.'); };
function validaS(v) {
  const x = { id: idNuevo(), f: hoy(), h: hora(), titulo: tx(v.titulo, 140) };
  if (!D.servicios[v.servicio]) falla('Elige el tipo de servicio.'); x.servicio = v.servicio;
  for (const k of ['nombre', 'tipo', 'carnet', 'sexo', 'carrera']) if (!(x[k] = tx(v[k], 100))) falla('Completa todos los campos obligatorios.');
  x.edad = edadOk(v.edad);
  return x;
}
const entero = v => { const n = Number(v); return Number.isInteger(n) && n >= 0 ? n : falla('Usa números enteros, sin negativos.'); };
const unico = (k, n, id) => { n = tx(n, 90); if (!n) falla('Escribe un nombre.'); if (arr(D[k]).some(x => x.id !== id && norm(x.nombre) === norm(n))) falla(`«${n}» ya existe.`); return n; };
async function alta(k, n) { n = unico(k, n); await pon(k + '/' + ({ materias: 'MAT-', categorias: 'CAT-', servicios: 'SER-', carreras: 'CAR-' }[k]) + Date.now().toString(36), { nombre: n, ...(k === 'materias' ? { color: Object.keys(D.materias).length % 8 } : {}) }); $('#n-' + k).value = ''; toast('Agregada'); }
// Un código ya usado se envía solo si la persona lo confirma: el personal lo vinculará a su cuenta
let codOK = '';
function confirmaCodigo(c) { if (codOK === c) return true; codOK = c; toast(`El código ${c} ya está registrado. Si es tuyo, pulsa Enviar otra vez y la biblioteca lo vinculará a tu cuenta. Si no, corrígelo.`, 'mal'); return false; }

const corre = async (f, bt) => { if (bt?.disabled) return; if (bt) bt.disabled = true; try { await f(); } catch (e) { error(e); } finally { if (bt) bt.disabled = false; } };
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || !listo) return;
  const a = b.dataset.a, i = a.indexOf(':'), n = i < 0 ? a : a.slice(0, i); corre(() => A[n](i < 0 ? '' : a.slice(i + 1)), b);
});
document.addEventListener('submit', e => { e.preventDefault(); const f = e.target; corre(() => F[f.id](Object.fromEntries(new FormData(f)), f), f.querySelector('button.p,button:not([type=button])')); });
document.addEventListener('input', async e => {
  const t = e.target;
  if (t.dataset.s) { const [a, b] = t.dataset.s.split('.'); S[a][b] = t.value; if (a === 'mos' && b === 'q') S.mos.libro = ''; if (t.dataset.s === 'pre.q') S.pre.n = 60; pinta(); }
  if (t.id === 'pb' && user) { const r = t.value.trim() ? await user.search(t.value) : []; pon1('#pr', r.filter(p => !p.isMe && !D.personal[p.id]).map(p => `<button class="pick" data-a="conpersonal:${esc(p.id)}"><div></div><div><b>${esc(p.name)}</b></div>${tag('', 'Agregar')}</button>`).join('')); }
  if (t.id === 's-carnet' && esStaff()) { const l = lectorDe(t.value); if (l) { $('#s-edad').value = l.edad ?? ''; $('#s-sexo').value = l.sexo ?? ''; $('#s-nombre').value = nomL(l); $('#s-tipo').value = l.tipo; $('#s-carrera').innerHTML = opcCar(l.carrera); } }
  if (t.id === 's-tipo' && t.value === 'Docente' && !$('#s-carnet').value) $('#s-carnet').value = 'N/A';
  if (t.dataset.s?.startsWith('ser.')) S.ser.n = 60;
  if (t.id === 'l-tipo') { const c = $('#l-codigo'); if (!c.readOnly) c.value = sigue(t.value); }
});
setInterval(() => { if (S.v === 'panel' && !document.hidden) pinta(); }, 30000);
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (listo && h !== S.v) ir(h); });
addEventListener('claude:export', e => { if (S.v === 'prestamos' && esStaff()) e.detail.setRows('#pl', loans().sort(nuevo).map(p => ({ Orden: p.orden, Lector: nomL(D.lectores[p.lector]), Libro: titB(p.libro), Estado: est(p), Entregado: p.entrega || '', Límite: p.limite || '', Devuelto: p.devuelto || '' }))); });

// Conserva la pantalla y lo escrito cuando la página se actualiza
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ S, modal: modalAct, val: [...document.querySelectorAll('#modal input,#modal select,#view form input,#view form select')].filter(e => e.id).map(e => [e.id, e.type === 'radio' ? e.checked : e.value]) }));

async function inicia(prev) {
  const use = window.claude?.use;
  const msg = (t, s) => { $('#view').innerHTML = `<h1>${t}</h1><p class="mute">${s}</p>`; };
  if (!use) return msg('Abre la biblioteca desde Claude', 'Esta página necesita su base de datos para funcionar.');
  [db, user, descargas] = await Promise.all(['db', 'user', 'downloads'].map(n => use(n).catch(() => null)));
  if (!db) return msg('Inicia sesión para entrar', 'La biblioteca solo está disponible para personas con acceso a esta página.');
  if (user) { yo = await user.me(); admin = yo.isOwner; staff = yo.canEdit || yo.isOwner; if (yo.id) nombres[yo.id] = yo.name; }
  if (prev?.S) S = { ...S, ...prev.S };
  let faltan = 0, tarda;
  const arranca = () => { clearTimeout(tarda); listo = true; ir(location.hash.slice(1) || S.v); if (prev?.modal && M[prev.modal.n]) try { abre(prev.modal.n, prev.modal.a); } catch { } for (const [i, v] of prev?.val || []) { const e = document.getElementById(i); if (e) e.type === 'radio' ? e.checked = v : e.value = v; } };
  const sub = (ref, f) => {
    faltan++; let ok = false; const ya = () => { if (!ok) { ok = true; if (!--faltan) return arranca(); } pinta(); };
    ref.onSnapshot(s => { f(s); if (!s.metadata.fromCache || ok) ya(); }, e => { console.error(e); if (e.code === 'revoked') toast('Se perdió la conexión con la base de datos. Vuelve a abrir la página.', 'mal'); ya(); });
  };
  tarda = setTimeout(() => { if (!listo) msg('La biblioteca tarda en responder', 'Seguimos intentando conectar. Revisa tu conexión a internet.'); }, 10000);
  const colec = c => sub(db.collection(c), s => { D[c] = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); });
  ['libros', 'materias', 'categorias', 'servicios', 'carreras', 'config', 'codigos', ...(staff ? ['lectores', 'registros', 'prestamos', 'movimientos', 'solicitudes', 'personal', 'atenciones', 'usos'] : [])].forEach(colec);
  if (yo.id) { const u = yo.id; sub(db.doc('lectores/' + u), s => { D.mio = s.exists ? s.data() : {}; }); sub(db.doc('registros/' + u), s => { D.reg = s.exists ? s.data() : null; }); sub(db.doc('mis/' + u), s => { D.mis = s.exists ? s.data().ordenes || [] : []; }); sub(db.doc('usos/' + u), s => { D.uso = s.exists ? s.data().items || {} : {}; }); sub(db.doc('solicitudes/' + u), s => { D.sol = s.exists ? s.data().items || {} : {}; }); }
}
if (hot?.ready) hot.ready(inicia); else inicia(hot?.data);
}

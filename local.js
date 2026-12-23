// Versión pública de demostración: guarda los datos en el navegador de cada visitante.
// Expone la misma interfaz (db, user, downloads) que usa app.js.
window.BIBLIOTECA_LOCAL = true;
(() => {
  const CLAVE = 'biblioteca-demo-v1';
  const d = new Date(), hoy = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  let T;
  const carga = () => { try { return JSON.parse(localStorage.getItem(CLAVE)); } catch { return null; } };
  const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(T)); } catch { } };
  T = carga() || Object.fromEntries(crearSemilla(hoy));
  // Quien ya había abierto la demo recibe las listas nuevas sin perder sus datos
  if (!Object.keys(T).some(k => k.startsWith('servicios/'))) for (const [r, v] of crearSemilla(hoy)) if (/^(servicios|carreras|atenciones)\//.test(r)) T[r] = v;
  // Completa en datos guardados antes lo que ahora pide el préstamo
  const base = Object.fromEntries(crearSemilla(hoy));
  for (const r in T) {
    if (r.startsWith('prestamos/') && T[r].demo && !T[r].pedidoH && base[r]?.lector === T[r].lector && base[r].libro === T[r].libro) for (const k of ['pedidoH', 'entregaH', 'devueltoH']) if (base[r][k] && T[r][k.slice(0, -1)]) T[r][k] = base[r][k];
    if (r.startsWith('servicios/') && T[r].modo === undefined) T[r].modo = base[r]?.modo || '';
    if (r.startsWith('lectores/') && T[r].demo && !T[r].edad && base[r]) Object.assign(T[r], { edad: base[r].edad, sexo: base[r].sexo, carrera: base[r].carrera });
  }
  guarda();
  const oyentes = new Set(), avisa = () => oyentes.forEach(f => f());
  addEventListener('storage', e => { if (e.key === CLAVE) { T = carga() || T; avisa(); } });
  const copia = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  const foto = (id, v) => ({ id, exists: v !== undefined, data: () => copia(v), metadata: { fromCache: false, hasPendingWrites: false } });
  const escribe = async f => { f(); guarda(); avisa(); };
  const oye = lee => f => { const g = () => f(lee()); oyentes.add(g); queueMicrotask(g); return () => oyentes.delete(g); };
  const doc = r => {
    const lee = () => foto(r.split('/').pop(), T[r]);
    return {
      get: async () => lee(), onSnapshot: oye(lee),
      set: v => escribe(() => { T[r] = copia(v); }),
      update: async v => { if (T[r] === undefined) throw { code: 'invalid_argument' }; return escribe(() => { T[r] = { ...T[r], ...copia(v) }; }); },
      delete: () => escribe(() => { delete T[r]; }),
      acquire: async () => ({ acquired: true })
    };
  };
  const collection = (c, w) => {
    const lee = () => ({ docs: Object.entries(T).filter(([k, v]) => k.startsWith(c + '/') && (!w || v[w[0]] === w[1])).map(([k, v]) => foto(k.slice(c.length + 1), v)), metadata: { fromCache: false, hasPendingWrites: false } });
    return { where: (k, _, v) => collection(c, [k, v]), limit() { return this; }, get: async () => lee(), onSnapshot: oye(lee) };
  };
  const yo = { id: 'demo', name: 'Administrador demo', isOwner: true, canEdit: true };
  const caps = {
    db: { doc, collection },
    user: { me: async () => yo, profiles: async ids => Object.fromEntries(ids.map(i => [i, { id: i, name: i === yo.id ? yo.name : '', roles: null }])), search: async () => [] },
    downloads: { save: async ({ filename, data }) => {
      const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: 'text/csv;charset=utf-8' }));
      a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return { status: 'saved' };
    } }
  };
  window.claude = { use: async n => caps[n] || null };
})();

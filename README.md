# Biblioteca Universitaria

Demo de un sistema de gestión de biblioteca: catálogo, préstamos y devoluciones por código de estudiante o docente, registro de lectores, registro de servicios (lectura, consultas, laptops, solvencias, capacitaciones), inventario por stock, materias, carreras y reportes.

Todos los libros, autores, ISBN y personas son ficticios.

## Ver en local

```bash
npx serve .
```

No necesita instalación ni compilación. También se puede abrir `index.html` directamente.

## Archivos

| Archivo | Contenido |
| --- | --- |
| `index.html` | Estructura y estilos |
| `app.js` | Pantallas, reglas de préstamo e inventario |
| `semilla.js` | Datos de prueba con fechas relativas al día actual |
| `local.js` | Almacenamiento en el navegador (localStorage) |

## Alcance de la demo

- Cada visitante entra como administrador y tiene su propia copia de los datos en su navegador.
- «Ver como lector» muestra la vista de estudiante o docente.
- En Configuración se pueden borrar o restaurar los datos de prueba.
- No tiene inicio de sesión ni base de datos compartida, así que no debe usarse con datos reales.

## Autor

© 2026 · Creado por Ing. Brandon Isaac Cruz Reyes

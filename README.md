# ARIA Inventory & Mobility — web oficial

<p align="center">
  <img src="docs/preview.jpg" alt="Vista previa de ARIA Inventory & Mobility" width="900">
</p>


**[Ver en vivo / Live demo →](https://gabywakil.github.io/ARIA/)**

Tienda en línea de ARIA (Lechería, Anzoátegui): motos, vehículos, plantas eléctricas, energía solar, accesorios y ferretería.
Hecha en **React + TypeScript + Vite**. Diseño y desarrollo: GW Studios.

## Cómo correrla

```bash
npm install
npm run dev      # servidor local en http://localhost:5173
npm run build    # genera la carpeta dist/ lista para publicar
npm run preview  # sirve el build para revisarlo
```

## Publicar en GitHub Pages
1. Sube el proyecto a la rama `main`.
2. En GitHub: **Settings → Pages → Source: GitHub Actions**.
3. Cada push a `main` publica la web con `.github/workflows/deploy.yml`.

Las rutas usan `HashRouter` (`/#/catalogo`), así funcionan en GitHub Pages sin configuración extra.

## Estructura
```
src/
  data/        productos, categorías, textos de la marca e imágenes
  state/       carrito (con historial de facturas) y avisos
  components/  encabezado, pie, tarjeta de producto, íconos
  pages/       una página por ruta (se cargan bajo demanda)
  styles/      tokens de diseño (tokens.css) y estilos base
  lib/spring.ts  resortes, impulso y rubber-band al estilo Apple
  hooks/       riel con arrastre físico
DESIGN.md      sistema de diseño: color, tipografía, layout y principios
.agents/skills skill apple-design instalada con `npx skills add`
prototipo/     el prototipo HTML anterior, como referencia
```

## Rutas
| Ruta | Página |
|---|---|
| `/` | Inicio |
| `/catalogo` y `/catalogo/:categoria` | Catálogo con filtros |
| `/producto/:slug` | Ficha del producto |
| `/energia` | Plantas, alquiler y solar |
| `/servicios`, `/nosotros`, `/aliados`, `/noticias`, `/contacto` | Contenido |
| `/carrito` → `/pago` → `/recibo/:numero` | Compra, factura o cotización y recibo en PDF |

## Pendiente para producción
- Reemplazar textos y cifras de ejemplo (`src/data/site.ts`) con la información real de ARIA.
- Conectar el catálogo al panel de administrador (hoy vive en `src/data/products.ts`).
- Envío real del recibo por correo (necesita un backend o servicio de correo).
- Fotos de producto en alta resolución.

## Proyectos relacionados
- [Panel de administrador](https://github.com/gabywakil/ARIA_PanelAdmin)
- [Registro de aliados](https://github.com/gabywakil/ARIA_RegistroAliados)

## English

Online store for ARIA Inventory & Mobility (Lechería, Venezuela): motorcycles, vehicles, generators, solar energy, accessories and hardware. Built with **React + TypeScript + Vite**, with a cart, invoices/quotes and PDF receipts. Run it with `npm install` and `npm run dev`.

Related: [admin panel](https://github.com/gabywakil/ARIA_PanelAdmin) · [partner sign-up](https://github.com/gabywakil/ARIA_RegistroAliados)

---

Diseño y desarrollo: **Gabriella Wakil** · [GW Studios](https://www.instagram.com/gw.studios_/)  
Design & development: **Gabriella Wakil** · [GW Studios](https://www.instagram.com/gw.studios_/)

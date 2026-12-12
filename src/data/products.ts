// Catálogo de ARIA. La base sale de los catálogos de las marcas (src/data/catalog.json,
// generado con scripts/build-catalog.py). El panel admin agrega, edita u oculta productos encima de esta base.
import base from './catalog.json'

export type Category = 'Motos' | 'Cuatrimotos y UTV' | 'Vehículos' | 'Plantas eléctricas' | 'Energía solar' | 'Ferretería' | 'Repuestos'

export type Variant = { code: string; size: string; price: number | null }

export type Product = {
  id: number
  slug: string
  category: Category
  /** Subcategoría: p. ej. "Scooters eléctricos", "Herramientas de corte" */
  sub?: string
  brand: string
  name: string
  /** Precio en US$. null = precio a consultar */
  price: number | null
  rentPerDay?: number | null
  /** Nombre del archivo en src/assets/products, o una URL/dataURL subida desde el admin */
  image: string
  condition: 'Nuevo' | 'Usado'
  highlight: string
  description: string
  specs: Record<string, string>
  features?: string[]
  /** Fotos adicionales (claves de imagen), por ejemplo otros colores */
  gallery?: string[]
  variants?: Variant[]
  stock?: number
  hidden?: boolean
  /** Pedido mínimo acumulado en US$ (catálogos que se despachan por orden) */
  minOrder?: number
  featured?: boolean
}

export const CATEGORIES: { name: Category; slug: string; blurb: string }[] = [
  { name: 'Motos', slug: 'motos', blurb: 'Vento, Forza, Aichi, HJM y Loncin: de trabajo, urbanas, doble propósito, naked y eléctricas.' },
  { name: 'Cuatrimotos y UTV', slug: 'cuatrimotos', blurb: 'Loncin XWOLF, Hisun y Vento para campo, playa y trabajo pesado.' },
  { name: 'Vehículos', slug: 'vehiculos', blurb: 'Pickups ZX Auto, Toyota Corolla Cross, Nissan Sentra y GAC.' },
  { name: 'Plantas eléctricas', slug: 'plantas', blurb: 'Generadores Hyundai GD Power de 25 a 1000 kVA y Cummins residenciales.' },
  { name: 'Energía solar', slug: 'energia-solar', blurb: 'Inversores y paneles Greenenergy para casa, comercio y campo.' },
  { name: 'Ferretería', slug: 'ferreteria', blurb: 'Herramientas Tolsen, seguridad industrial, mallas y cerrajería Nexon y pintura ConstruY.' },
  { name: 'Repuestos', slug: 'repuestos', blurb: 'Filtros, arranque y carga, suspensión, rodamientos, encendido y electricidad automotriz.' },
]

export const categoryBySlug = new Map(CATEGORIES.map((c) => [c.slug, c]))
export const slugByCategory = new Map(CATEGORIES.map((c) => [c.name, c.slug]))

export const BASE_PRODUCTS = base as unknown as Product[]

// Imágenes empaquetadas (WebP sin fondo). Vite les pone hash y solo incluye las que existen.
const files = import.meta.glob('../assets/products/*.webp', { eager: true, import: 'default' }) as Record<string, string>
const IMG = new Map(Object.entries(files).map(([k, v]) => [k.split('/').pop()!.replace('.webp', ''), v]))

// Fotos originales enviadas por ARIA (sin recortar ni retocar). Si existe una con la misma clave, manda sobre la anterior.
const fotos = import.meta.glob('../assets/fotos/*.webp', { eager: true, import: 'default' }) as Record<string, string>
const FOTO = new Map(Object.entries(fotos).map(([k, v]) => [k.split('/').pop()!.replace('.webp', ''), v]))
/** Fotos tomadas en sitio (estacionamiento, sala): se muestran a sangre, sin fondo blanco */
const SCENE = new Set(['vento-dakar','vento-nitrox','forza-scrambler','forza-evo','spike-disco','vento-gts','vento-thunderstar','vento-cyclone','forza-sf501','forza-batllos','forza-nova','spike-banda','vento-reptile','forza-savage','gd-50','gd-100','gd-30m','gd-25m','gd-30t','gd-33t','gd-75','gd-1000','construy-galon-caucho','construy-galon-esmalte','grandlion', 'terralord', 'moto-aventura', 'suv-blanca', 'cummins', 'panel550', 'gac', 'toyota-4runner', 'corolla-par', 'corolla-cross-plata', 'sentra-blanco', 'sentra-gris', 'toyota-corolla'])

export const imageSrc = (image: string) => (image.startsWith('data:') || image.startsWith('http') ? image : image.startsWith('cat:') ? `${import.meta.env.BASE_URL}catalogo/img/${image.slice(4)}.webp` : FOTO.get(image) ?? IMG.get(image) ?? '')
/** 'foto' = foto con fondo blanco, 'escena' = foto en sitio, 'recorte' = imagen antigua sin fondo */
export const imageKind = (image: string): 'foto' | 'escena' | 'recorte' => (SCENE.has(image) || image.endsWith('#cover') ? 'escena' : FOTO.has(image) || image.startsWith('cat:') ? 'foto' : 'recorte')
export const productImage = (p: Product) => imageSrc(p.image)

export const money = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: n < 100 && n % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(n)

/** Precio para mostrar: el menor de las variantes con precio, o el del producto */
export function fromPrice(p: Product): number | null {
  const vs = p.variants?.map((v) => v.price).filter((x): x is number => typeof x === 'number' && x > 0)
  if (vs?.length) return Math.min(...vs)
  return p.price && p.price > 0 ? p.price : null
}

export function priceLabel(p: Product) {
  const f = fromPrice(p)
  if (f === null) return 'Precio a consultar'
  return p.variants && p.variants.length > 1 ? `Desde ${money(f)}` : money(f)
}

export const IVA = 0.16

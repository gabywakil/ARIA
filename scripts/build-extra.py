"""Genera public/catalogo/extra.json: repuestos (18 catálogos + Vulko) y ferretería completa (Tolsen y Nexon).
Entradas en scripts/_src (extraídas de los PDF con parse_inv.py, parse_tol.py, miss.py, img_inv.py e img_ferr.py)."""
import json, re, os, hashlib, unicodedata, collections
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..')
SRC = os.path.join(HERE, '_src'); IMG = os.path.join(ROOT, 'public', 'catalogo', 'img')
MIN600 = {'UNIFAP','ZEN','CHAMPION','NACIONAL','ZM','FILTRO','DDT','MASTER','OSSROM','PROPARTS','OLIMPIC','NTS','ENZO','PFI','GAUS','SAKURA','CONECTORES'}  # + Nexon
LOW = {'DE','LA','EL','CON','SIN','PARA','DEL','Y','O','EN','LOS','LAS','AL','A','X'}
def nice(s):
    out = []
    for i, w in enumerate(s.split()):
        core = re.sub(r'[^A-Za-zÁÉÍÓÚÑáéíóúñ]', '', w)
        if re.search(r'\d', w) or (core and len(core) <= 3 and core.isupper() and core not in LOW and i > 0) or ('-' in w and len(w) <= 6):
            out.append(w)
        elif w.upper() in LOW and i > 0: out.append(w.lower())
        else: out.append(w[:1].upper() + w[1:].lower())
    return ' '.join(out)
def slug(s):
    s = unicodedata.normalize('NFD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')[:70]
def short(s, n=78):
    if len(s) <= n: return s
    return s[:n].rsplit(' ', 1)[0] + '…'
FAM = [
    ('Filtros', ('FILTRO',)), ('Suspensión', ('AMORTIGUADOR','BUJE','ROTULA','TIJERA','MESETA','BASE')),
    ('Arranque y carga', ('BENDIX','ARRANQUE','ALTERNADOR','AUTOMATICO','AUT','CARBONERA','CARBONES','INDUCIDO','REGULADOR','ROTOR','ESTATOR','DIODERA','TRIDIODO','SOLENOIDE','CAMPOS','PUENTE','PLANETARIO','PIÑON','HORQUILLA','CONMUTADOR','COLECTOR','POLEA','TAPA','RETENEDOR','PISTA-ANILLO')),
    ('Encendido', ('BUJIA','BUJIAS','BOBINA','DISTRIBUIDOR','CABLES')),
    ('Rodamientos y cubos', ('ROLINERA','CUBO','RODAMIENTO','COPA')),
    ('Electricidad y conectores', ('CONECTOR','CONECTORES','SOCATE','SWITCH','RELAY','FUSIBLE','FUSIBLES','FLASHER','TERMINAL','BOMBILLO','RESISTENCIA','MODULO','BORNES')),
    ('Sensores', ('SENSOR',)), ('Bocinas', ('BOCINA','BOCINAS','CORNETAS')),
    ('Enfriamiento y bombas', ('ELECTRO','ELECTROVENTILADOR','BOMBA','ASPA','VALVULA','LIQUIDO','TERMOSTATO')),
    ('Transmisión', ('CORONA','ARO','SINCRONIZADOR','EJE','CRUCETA')),
    ('Motor', ('EMPACADURA','CAMISA','ANILLOS','CILINDRO','CILINDROS','INYECTOR','MOTOR')),
]
def family(desc):
    w = re.split(r'[\s(]', desc.upper())[0]
    for name, keys in FAM:
        if w in keys: return name
    return 'Otros repuestos'
def brand_of(marca, cat):
    m = re.sub(r'\s+.*$', '', marca.replace(' -', '').strip()).upper()
    fix = {'CHAMPIO':'Champion','PROPART':'Proparts','GAUSS':'Gauss','TTC':'TTC','DR':'Dr Care','AP':'AP USA','ACDELCO':'ACDelco','F1':'F1','JAC':'JAC','NO':cat.title(),'IMPORTA':cat.title(),'CUB':cat.title()}
    if m in fix: return fix[m]
    return m.title() if m else cat.title()

products = []
# ---------- Repuestos ----------
R = json.load(open(os.path.join(SRC, 'inv.json')))
hashes = collections.Counter()
for r in R:
    p = os.path.join(IMG, 'r', f"{r['img']}.webp") if r.get('img') else None
    r['h'] = hashlib.md5(open(p, 'rb').read()).hexdigest() if p and os.path.exists(p) else None
    hashes[r['h']] += 1
placeholder = {h for h, n in hashes.items() if n > 20}
seen = set()
for i, r in enumerate(R):
    if r['code'] in seen: continue
    seen.add(r['code'])
    desc = r['desc']
    name = nice(short(desc))
    specs = {'Código': r['code']}
    if r['ru']: specs['Referencia universal'] = r['ru']
    if r['ra'] and r['ra'] != r['ru']: specs['Referencia del artículo'] = r['ra']
    b = brand_of(r['marca'], r['cat'])
    specs['Marca'] = b
    pr = dict(id=100000 + i, slug=slug(f"{name}-{r['code']}"), category='Repuestos', sub=family(desc), brand=b, name=name, price=None,
              image=f"cat:r/{r['img']}" if r.get('img') and r['h'] not in placeholder else '', condition='Nuevo',
              highlight=f"Código {r['code']}" + (f" · Ref. {r['ru']}" if r['ru'] else ''), description=nice(desc) + '.', specs=specs)
    if r['cat'] in MIN600: pr['minOrder'] = 600
    products.append(pr)

# ---------- Ferretería ----------
old = {o['c']: o['s'] for o in json.load(open(os.path.join(ROOT, 'public', 'catalogo', 'ferreteria.json')))}
def nexon_sec(t):
    t = t.lower()
    if 'malla' in t or 'alambre' in t: return 'Mallas y alambres'
    if any(k in t for k in ('manilla', 'cerradura', 'candado', 'bisagra', 'cerrojo', 'pomo')): return 'Cerrajería'
    if 'electrodo' in t or 'soldad' in t: return 'Electrodos'
    if 'pintura' in t or 'brocha' in t or 'rodillo' in t: return 'Pintura'
    return 'Electricidad e iluminación'
F = json.load(open(os.path.join(SRC, 'ferr_all.json')))
for i, x in enumerate(F):
    rows = [r for r in x['rows'] if r['code']]
    if not rows: continue
    title = nice(re.sub(r'\s+', ' ', x['title']).strip())
    if x['brand'] == 'Nexon':
        sec = nexon_sec(title)
    else:
        sec = old.get(rows[0]['code']) or (x['section'].strip().capitalize() if x['section'] and x['section'] != 'MUNDO' else 'Otras herramientas')
        sec = sec[:1].upper() + sec[1:].lower()
    nexon = x['brand'] == 'Nexon'
    variants = [dict(code=r['code'], size=r['size'], price=None) for r in rows]  # sin precios: llegan en el recibo
    pr = dict(id=200000 + i, slug=slug(f"{x['brand']}-{title}-{rows[0]['code']}"), category='Ferretería', sub=sec, brand=x['brand'], name=title,
              price=None, image=f"cat:f/{x['img']}" if x.get('img') else '', condition='Nuevo',
              highlight=(f"{len(variants)} medidas, desde el código {variants[0]['code']}" if len(variants) > 1 else f"Código {variants[0]['code']}"),
              description=(', '.join(x['features'][:2]) + '.') if x.get('features') else f"{title} {x['brand']}.", specs={'Sección': sec, 'Marca': x['brand']})
    if x.get('features'): pr['features'] = x['features']
    if len(variants) > 1: pr['variants'] = variants
    elif variants[0]['size']: pr['specs']['Medida'] = variants[0]['size']
    if nexon: pr['minOrder'] = 600
    products.append(pr)
# sin foto: se ocultan del catálogo hasta que el cliente suba una desde el admin
for p in products:
    p['image'] = p['image'] or {'tolsen-espatula-para-vidrio-retractil-30105':'cat:f/tolsen-30105','nexon-cajetin-plastico-4x2-rectangular-caj4x2':'cat:f/nexon-caj4x2'}.get(p['slug'],'')
    if not p['image']: p['hidden'] = True
# slugs únicos
cnt = collections.Counter()
for p in products:
    cnt[p['slug']] += 1
    if cnt[p['slug']] > 1: p['slug'] += f"-{cnt[p['slug']]}"
json.dump(products, open(os.path.join(ROOT, 'public', 'catalogo', 'extra.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
c = collections.Counter((p['category'], p.get('sub')) for p in products)
print(len(products), sum(1 for p in products if not p['image']), 'sin foto')
for k, v in sorted(c.items(), key=lambda kv: -kv[1])[:40]: print(v, k)

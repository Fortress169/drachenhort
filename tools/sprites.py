# Baut aus den KI-Rohbildern (art/roh) die Spiel-Grafiken:
#   assets/sprites/<id>.png  = 4 Posen nebeneinander, Fußpunkt je Zelle gleich
#   assets/bg/<id>.jpg       = Hintergründe
#   js/config/art.js         = Maße und Posen
# Aufruf (im Repo): python3 -I tools/sprites.py
# Braucht Pillow + numpy (nur beim Bauen, nicht im Spiel).
import json, os, sys
from collections import deque
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, 'art', 'roh')
OUT = os.path.join(ROOT, 'assets', 'sprites')
BG = os.path.join(ROOT, 'assets', 'bg')
ST = 2  # gespeicherte Pixel je Spiel-Einheit

HERO = ['ruhe', 'angriff', 'getroffen', 'boden']
BOSS = ['ruhe', 'ausholen', 'angriff', 'getroffen']
# id: (Rohdatei, Höhe in Spiel-Einheiten, Posen)
SHEETS = {
  'bruno': ('bruno.jpg', 80, HERO), 'bruno2': ('bruno2.jpg', 90, HERO),
  'sela': ('sela.jpg', 78, HERO), 'sela2': ('sela2.jpg', 90, HERO),
  'fizzwick': ('fizzwick.jpg', 72, HERO), 'nyx': ('nyx.jpg', 78, HERO),
  'linde': ('linde.jpg', 80, HERO), 'baer': ('baer.jpg', 74, HERO), 'pip': ('pip.jpg', 78, HERO),
  'goblin': ('goblin.jpg', 70, HERO), 'goblinKrieger': ('goblinKrieger.jpg', 74, HERO), 'schamane': ('schamane.jpg', 78, HERO),
  'fledermaus': ('fledermaus.jpg', 52, HERO), 'schleim': ('schleim.jpg', 60, HERO), 'pilzling': ('pilzling.jpg', 64, HERO), 'steingolem': ('steingolem.jpg', 92, HERO),
  'wren': ('wren.jpg', 78, HERO), 'wren2': ('wren2.webp', 90, HERO),
  'nyx2': ('nyx2.webp', 92, HERO), 'fizzwick2': ('fizzwick2.webp', 86, HERO),
  'theo': ('theo.webp', 80, HERO), 'theo2': ('theo2.webp', 92, HERO, 'spill'),
  'linde2': ('linde2.webp', 92, HERO), 'baer2': ('baer2.webp', 84, HERO), 'pip2': ('pip2.webp', 88, HERO, 'spill'),
  'klapperskelett': ('klapperskelett.webp', 80, HERO, 'spill'), 'skelettBogner': ('skelettBogner.webp', 78, HERO, 'spill'),
  'irrlicht': ('irrlicht.webp', 58, HERO, 'spill'), 'grabwichtel': ('grabwichtel.webp', 64, HERO, 'spill'),
  'orkRaufbold': ('orkRaufbold.webp', 86, HERO, 'spill', 'flip02'), 'wargReiter': ('wargReiter.webp', 88, HERO, 'spill'),
  'orkSchamane': ('orkSchamane.webp', 84, HERO, 'spill', 'flip02'),
  'eiskobold': ('eiskobold.webp', 72, HERO, 'spill', 'flip02'),
  'frostwolf': ('frostwolf.webp', 70, HERO, 'spill', 'flip2'),
  'yeti': ('yeti.webp', 96, HERO, 'spill', 'flip2'),
  'frostgeist': ('frostgeist.webp', 66, HERO, 'spill', 'flip2'),
  'glutsalamander': ('glutsalamander.webp', 58, HERO, 'spill'),
  'feuerkobold': ('feuerkobold.webp', 68, HERO, 'spill', 'flip2'),
  'lavagolem': ('lavagolem.webp', 96, HERO, 'spill', 'flip2'),
  'aschegeist': ('aschegeist.webp', 66, HERO, 'spill', 'flip2'),
  'drachling': ('drachling.jpg', 62, HERO, 'spill'),
  'koboldWaechter': ('koboldWaechter.jpg', 72, HERO, 'spill'),
  'schuppenkrieger': ('schuppenkrieger.jpg', 84, HERO, 'spill'),
  'gierkiste': ('gierkiste.jpg', 62, HERO, 'spill'),
  'brockenbauch': ('brockenbauch.png', 128, BOSS), 'rasselbein': ('rasselbein.jpg', 118, BOSS),
  'grimmzahn': ('grimmzahn.jpg', 118, BOSS), 'glitzerkralle': ('glitzerkralle.jpg', 118, BOSS, 'flip3'),
  'glutmaul': ('glutmaul.jpg', 128, BOSS), 'hortdrache': ('hortdrache.jpg', 130, BOSS, 'flip3'),
  # Dinge: Truhe (zu, öffnet, voll, leer), Lagerfeuer (4 Flammen-Bilder als Animation)
  'truhe': ('truhe.jpg', 46, ['zu', 'oeffnet', 'voll', 'leer'], 'spill'), 'lagerfeuer': ('lagerfeuer.jpg', 56, ['f1', 'f2', 'f3', 'f4']),
  # Ereignis-Dinge: 4 verschiedene Dinge je Blatt, Größe nach dem höchsten (Posen = prop-Namen aus TAC_EVENTS)
  'dinge-hoehlen1': ('dinge-hoehlen1.jpg', 62, ['wand', 'gefesselt', 'pilze', 'lore'], 'max'),
  'dinge-hoehlen2': ('dinge-hoehlen2.jpg', 62, ['wuerfel', 'wasser', 'schrein', 'bruecke'], 'max'),
  'dinge-friedhof': ('dinge-friedhof.webp', 70, ['grabstein', 'gruft', 'geist', 'schaufel'], 'max', 'spill'),
  'dinge-steppe': ('dinge-steppe.webp', 66, ['schlaefer', 'wagen', 'nest', 'trommel'], 'max'),
  'dinge-frost': ('dinge-frost.webp', 66, ['kristall', 'quelle', 'schneemann', 'eisloch'], 'max', 'spill'),
  'dinge-glut': ('dinge-glut.webp', 70, ['esse', 'salamander', 'spiegel', 'geysir'], 'max', 'spill'),
  'dinge-wetter': ('dinge-wetter.jpg', 72, ['nebel', 'sturm', 'asche', 'lava'], 'max', 'spill'),
  'dinge-gelaende': ('dinge-gelaende.jpg', 72, ['hang', 'spalte', 'geroell', 'knochen'], 'max', 'spill'),
  # Dorf-Gebäude: 4 Ausbaustufen je Blatt, gemeinsamer Maßstab (größte Stufe = Höhe)
  'haus-truhe': ('haus-truhe.webp', 220, ['s1', 's2', 's3', 's4'], 'max', 'spill', 'fine'),
  'haus-taverne': ('haus-taverne.webp', 220, ['s1', 's2', 's3', 's4'], 'max', 'spill', 'fine'),
  'haus-tempel': ('haus-tempel.webp', 220, ['s1', 's2', 's3', 's4'], 'max', 'spill', 'fine', 'green'),
  'haus-kraeuter': ('haus-kraeuter.webp', 220, ['s1', 's2', 's3', 's4'], 'max', 'spill', 'fine'),
  'haus-schmiede': ('haus-schmiede.webp', 220, ['bau', 's1', 's2', 's3'], 'max', 'spill', 'fine', 'green'),
  'haus-turm': ('haus-turm.webp', 250, ['bau', 's1', 's2', 's3'], 'max', 'spill', 'fine', 'green'),
  'bauplatz': ('bauplatz.webp', 160, ['gesperrt', 'frei', 'brunnen', 'aushang'], 'max', 'spill', 'fine'),
}
# Hintergründe: (Rohdatei, Anteil der Bildhöhe, auf dem die Bodenlinie liegt)
BACKS = {'hoehlen': ('bg-hoehlen.jpg', 0.84), 'friedhof': ('bg-friedhof.webp', 0.89), 'steppe': ('bg-steppe.webp', 0.86),
         'frostgipfel': ('bg-frost.webp', 0.85), 'glutschlund': ('bg-glut.webp', 0.86), 'drachenhort': ('bg-hort.webp', 0.86),
         'dorf1': ('bg-dorf1.webp', 0), 'dorf2': ('bg-dorf2.webp', 0), 'dorf3': ('bg-dorf3.webp', 0), 'weltkarte': ('bg-weltkarte.webp', 0),
         **{f'innen-{b}': (f'bg-innen-{b}.webp', 0) for b in ('schmiede', 'turm', 'tempel', 'kraeuter', 'taverne', 'truhe')}}  # Bodenlinie mitten auf der Bodenfläche, nicht an der Felskante

# Symbole: 3×3-Raster je Blatt → assets/icons/<name>.png (quadratisch, ICON_PX)
ICONS = {
  'sym-leiste': ['dorf', 'karte', 'abenteuer', 'helden', 'tasche', 'staerke', 'erfahrung', 'einstellungen', 'aufgaben'],
  'sym-karte': ['kampf', 'elite', 'truhe', 'rast', 'ereignis', 'boss', 'gold', 'kraeuter', 'glutschuppe'],
  'sym-werte': ['lp', 'schaden', 'krit', 'schutz', 'tempo', 'aufsteigen', 'angeschlagen', 'steckbrief', 'erfolg'],
  'sym-taverne': ['tal-kraeuter', 'tal-feilscher', 'tal-spuren', 'tal-flink', 'tal-glueck', 'bierkrug', 'auftrag', 'neue-gesichter', 'stufe'],
  'sym-vorrat': ['s-heiltrank', 's-feuertrank', 's-frosttrank', 's-verband', 'm-kraeuter', 'm-handel', 'm-jagd', 'soeldner', 'goldsack'],
  'sym-ruestung': ['i-lederkappe', 'i-eisenhelm', 'i-hoernerhelm', 'i-lederwams', 'i-kettenhemd', 'i-schuppenpanzer', 'i-gluecksbringer', 'i-amulett', 'i-talisman'],
  'sym-waffen1': ['i-kurzschwert', 'i-breitschwert', 'i-jagdbogen', 'i-langbogen', 'i-zauberstab', 'i-kristallstab', 'i-streitkolben', 'i-lichtkolben', 'schmiede-plus'],
  'sym-waffen2': ['i-dolche', 'i-schattenklingen', 'i-streithammer', 'i-sonnenhammer', 'i-wurzelstab', 'i-bluetenstab', 'i-laute', 'i-silberlaute', 'neu-verteilen'],
  'sym-skill1': ['a-hieb', 'a-schildstoss', 'a-wirbelhieb', 'a-eiserner', 'a-schuss', 'a-doppelschuss', 'a-pfeilregen', 'a-adlerauge', 'a-tauschen'],
  'sym-skill2': ['a-funke', 'a-feuerball', 'a-frostnova', 'a-kettenblitz', 'a-kolben', 'a-heillicht', 'a-segen', 'a-laeuterung', 'a-passen'],
  'sym-skill3': ['a-stich', 'a-giftklinge', 'a-schattenschritt', 'a-rauchbombe', 'a-lichthieb', 'a-schutzschild', 'a-richtspruch', 'a-weihe', 'kombo'],
  'sym-skill4': ['a-dornen', 'a-ranken', 'a-sporen', 'a-baer', 'a-spottvers', 'a-schlaflied', 'a-kriegslied', 'a-mutmacher', 'duo'],
  'sym-extra': ['a-schildwall', 'a-sturmpfeil', 'a-meteor', 'a-sonnenwunder', 'a-prankenhieb', 'a-bruellen', 't-bruno', 't-wren', 'heldenmodus'],
  'sym-meister': ['a-schattentanz', 'a-gottesurteil', 'a-wildwuchs', 'a-heldenballade', 't-fizzwick', 't-sela', 't-nyx', 't-theo', 't-pip'],
  'sym-anzeige1': ['besser', 'gesperrt', 'erledigt', 'auto', 'nochmal', 'selbst', 'warnung', 'riskant', 'beste'],
  'sym-anzeige2': ['sichern', 'laden', 'werkzeug', 'hier', 'unterwegs', 'tempel', 'aufraeumen', 'belohnung', 'unbekannt'],
  'sym-plaetze': ['p-helm', 'p-ruestung', 'p-waffe', 'p-amulett', 'sockel', 'zange', 'vergleich', 'set', 'herkunft'],
  'sym-elemente': ['e-feuer', 'e-eis', 'e-blitz', 'e-licht', 'e-schatten', 'e-gift', 'e-natur', 'lebensraub', 'heilkraft'],
  'sym-gebiete': ['g-1', 'g-2', 'g-3', 'g-4', 'g-5', 'g-6', 'ep-dorf', 'ep-stadt', 'ep-burg'],
  'sym-regeln': ['r-dunkel', 'r-ruhelos', 'r-trommeln', 'r-kaelte', 'r-hitze', 'r-furcht', 'umkehren', 'wartezeit', 'erschoepft'],
  'sym-edelsteine1': ['gem-rubin-1', 'gem-rubin-2', 'gem-rubin-3', 'gem-rubin-4', 'gem-saphir-1', 'gem-saphir-2', 'gem-saphir-3', 'gem-saphir-4', 'gem-beutel'],
  'sym-edelsteine2': ['gem-smaragd-1', 'gem-smaragd-2', 'gem-smaragd-3', 'gem-smaragd-4', 'gem-topas-1', 'gem-topas-2', 'gem-topas-3', 'gem-topas-4', 'schleifstein'],
  'sym-gebiet1': ['i-grubenhelm', 'i-flickwams', 'i-kristallzahn', 'i-knochenhelm', 'i-totengraebermantel', 'i-seelenstein', 'i-orkhelm', 'i-fellpanzer', 'i-wolfszahnkette'],
  'sym-gebiet2': ['i-eiskristallhelm', 'i-frostpanzer', 'i-schneeflocke', 'i-lavahelm', 'i-obsidianpanzer', 'i-feueropal', 'i-drachenhelm', 'i-drachenschuppen', 'i-drachenauge'],
  'sym-schmiede': ['erz', 'zerlegen', 'schmieden', 'siegel-1', 'siegel-2', 'siegel-3', 'siegel-4', 'siegel-5', 'siegel-6'],
  'sym-turm': ['rune-feuer', 'rune-eis', 'rune-blitz', 'rune-licht', 'rune-schatten', 'forschung', 'sanduhr', 'verzaubern', 'forschung-fertig'],
  'sym-tempel': ['segen-lebenskraft', 'segen-schutzengel', 'segen-reinheit', 'segen-glueck', 'segen-kampfgeist', 'segen-weisheit', 'altar', 'gebet', 'weihwasser'],
  'sym-traenke': ['s-feuerflasche', 's-gegengift', 's-phoenixfeder', 's-steinhaut', 's-kraftelixier', 's-schattentinktur', 'rezeptbuch', 'kessel', 'kraeuterbeet'],
  'sym-taverne2': ['kopfgeld', 'steckbrief', 'kopfgeld-erfuellt', 'haendler', 'angebot', 'expedition', 'lagerplatz', 'tagesgeschenk', 'schatzkarte'],
  'sym-legende': ['i-drachentoeter', 'i-sturmbogen', 'i-sternenstab', 'i-sonnenzepter', 'i-mondsicheln', 'i-himmelshammer', 'i-weltenbaumstab', 'i-goldharfe', 'set-bonus'],
}
# Söldner-Porträts: ein Blatt je Talent, 9 Gesichter → merc-<talent>-1 … -9
for _t in ('kraeuter', 'feilscher', 'spuren', 'flink', 'glueck'):
  ICONS['merc-' + _t] = ['merc-%s-%d' % (_t, i) for i in range(1, 10)]
ICON_PX = 128
NO_SPILL = {'t-nyx', 'a-schattentanz', 'kraeuter', 'm-kraeuter', 't-wren', 'a-giftklinge', 'merc-feilscher-5', 'tal-kraeuter', 'tal-glueck', 'unbekannt', 'i-sternenstab'}
GLOW = {'altar', 'gebet'}  # heller rosa Schein um das Symbol
DARK_CROP = {'gem-rubin-4', 'gem-saphir-4', 'gem-smaragd-4', 'gem-topas-4'}  # Lichtschein weg: nur die Ellipse um den dunklen Umriss bleibt  # eigenes Grün auf grünem Blatt


def icons(path, names, out):
  src = np.array(Image.open(path).convert('RGB')).astype(int)
  bg = np.median(np.concatenate([src[:10, :10].reshape(-1, 3), src[-10:, -10:].reshape(-1, 3)]), 0)
  r, g, b = src[..., 0], src[..., 1], src[..., 2]
  key = np.sqrt(((src - bg) ** 2).sum(-1)) < 120
  key |= ((r > g + 40) & (b > g + 40)) if bg[1] < bg[0] else ((g > r + 40) & (g > b + 40) & (g > 150))  # Schein in Hintergrundfarbe
  plain = np.sqrt(((src - bg) ** 2).sum(-1)) < 120
  key = grow(key, 1); plain = grow(plain, 1)
  H0, W0 = key.shape
  for i, name in enumerate(names):
    kk = plain if name in NO_SPILL else key
    if name in GLOW: kk = kk | grow((r > 238) & (g - b < 30) & (g < 200) & (b > 125), 1)
    y0, x0 = (i // 3) * H0 // 3, (i % 3) * W0 // 3
    cell = ~kk[y0:y0 + H0 // 3, x0:x0 + W0 // 3]
    D = 4; small = cell[::D, ::D]; lab, sz = comps(small)
    big = max(sz.values()); keep = np.zeros(small.shape, bool)
    for k, v in sz.items():
      if v >= big * 0.004: keep |= lab == k
    m = np.kron(keep, np.ones((D, D), bool))[:cell.shape[0], :cell.shape[1]] & cell
    if name in DARK_CROP:
      cs = src[y0:y0 + H0 // 3, x0:x0 + W0 // 3]
      dy, dx = np.nonzero(m & (cs.sum(-1) < 200))
      cy, cx = (dy.min() + dy.max()) / 2, (dx.min() + dx.max()) / 2
      ry, rx = (dy.max() - dy.min()) / 2 + 3, (dx.max() - dx.min()) / 2 + 3
      yy, xx = np.mgrid[:m.shape[0], :m.shape[1]]
      m &= ((yy - cy) / ry) ** 2 + ((xx - cx) / rx) ** 2 <= 1
    ys, xs = np.nonzero(m)
    ya, yb, xa, xb = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    rgb = src[y0 + ya:y0 + yb, x0 + xa:x0 + xb].copy(); a = m[ya:yb, xa:xb]
    rgb[~a] = [38, 28, 40]                                   # Rand färbt beim Verkleinern dunkel statt bunt
    im = Image.fromarray(np.dstack([rgb.clip(0, 255), a * 255]).astype(np.uint8), 'RGBA')
    side = max(im.size); sq = Image.new('RGBA', (side, side), (38, 28, 40, 0)); sq.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
    px = 192 if name.startswith('merc-') else ICON_PX  # Porträts größer
    sq.resize((px, px), Image.LANCZOS).save(os.path.join(out, name + '.png'), optimize=True)
    print('  icon', name)


def comps(mask):
  lab = np.zeros(mask.shape, np.int32); sizes = {}; n = 0
  H, W = mask.shape
  for y, x in zip(*np.nonzero(mask)):
    if lab[y, x]: continue
    n += 1; q = deque([(y, x)]); lab[y, x] = n; c = 0
    while q:
      cy, cx = q.popleft(); c += 1
      for ny, nx in ((cy + 1, cx), (cy - 1, cx), (cy, cx + 1), (cy, cx - 1)):
        if 0 <= ny < H and 0 <= nx < W and mask[ny, nx] and not lab[ny, nx]:
          lab[ny, nx] = n; q.append((ny, nx))
    sizes[n] = c
  return lab, sizes


def grow(m, n):
  for _ in range(n):
    e = m.copy(); e[1:] |= m[:-1]; e[:-1] |= m[1:]; e[:, 1:] |= m[:, :-1]; e[:, :-1] |= m[:, 1:]; m = e
  return m


def sheet(path, height, fit='first'):
  src = np.array(Image.open(path).convert('RGB')).astype(int)
  bg = np.median(np.concatenate([src[:10, :10].reshape(-1, 3), src[-10:, -10:].reshape(-1, 3), src[:10, -10:].reshape(-1, 3)]), 0)
  key = np.sqrt(((src - bg) ** 2).sum(-1)) < 110
  if 'spill' in fit:  # Glanz/Funken in Hintergrundfarbe getönt (z. B. rosa Funkeln bei Magenta) mit wegnehmen
    r, g, b = src[..., 0], src[..., 1], src[..., 2]
    key |= ((r > g + 35) & (b > g + 35)) if bg[1] < bg[0] else ((g > 190) & (g > r + 35) & (g > b + 35))  # nur helles Grün-Leuchten, dunkles Moos bleibt
  if 'green' in fit:  # grün getönter Rauch/Schein vor grünem Hintergrund (Gebäude ohne eigenes Grün)
    r, g, b = src[..., 0], src[..., 1], src[..., 2]
    key |= (g > r + 22) & (g > b + 22)
  key = grow(key, 2)                       # Farbsaum weg
  H0, W0 = key.shape
  D = 4
  small = ~key[::D, ::D]
  lab, sz = comps(small)
  quads = [[], [], [], []]
  for k, v in sz.items():
    if v < 5: continue
    ys, xs = np.nonzero(lab == k)
    q = (1 if ys.mean() * D >= H0 / 2 else 0) * 2 + (1 if xs.mean() * D >= W0 / 2 else 0)
    quads[q].append((v, k, ys, xs))
  frames = []
  for q in quads:
    keep = np.zeros(small.shape, bool)
    for _, k, _, _ in q: keep |= lab == k
    big = max(q)
    _, bk, bys, bxs = big
    full = np.kron(keep, np.ones((D, D), bool))[:H0, :W0] & ~key
    ys, xs = np.nonzero(full)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    bottom = bys.max()
    feet = bxs[bys >= bottom - 3]
    frames.append(dict(rgb=src[y0:y1, x0:x1], a=full[y0:y1, x0:x1], ax=feet.mean() * D + D / 2 - x0, ay=bottom * D + D - y0,
                       body=(bys.max() - bys.min()) * D))
  # flipNN: diese Zellen spiegeln (Pose schaut in die falsche Richtung), z. B. flip02 = Zelle 0 und 2
  for tok in fit.split():
    if tok.startswith('flip'):
      for c in tok[4:]:
        f = frames[int(c)]
        f['rgb'] = f['rgb'][:, ::-1]; f['a'] = f['a'][:, ::-1]; f['ax'] = f['rgb'].shape[1] - f['ax']
  s = height * ST / (max(f['body'] for f in frames) if 'max' in fit else frames[0]['body'])
  out = []
  for f in frames:
    im = Image.fromarray(np.dstack([f['rgb'].clip(0, 255), f['a'] * 255]).astype(np.uint8), 'RGBA')
    w, h = max(1, round(im.width * s)), max(1, round(im.height * s))
    sm = np.array(im.resize((w, h), Image.LANCZOS))
    sm[..., 3] = np.where(sm[..., 3] > 120, 255, 0)
    al = sm[..., 3] > 0
    pad = 2
    sm = np.pad(sm, ((pad, pad), (pad, pad), (0, 0)))
    alp = np.pad(al, pad)
    ring = grow(alp, 2) & ~alp
    sm[ring] = [38, 28, 40, 255]
    out.append(dict(px=sm, ax=f['ax'] * s + pad, ay=f['ay'] * s + pad))
  L = int(np.ceil(max(o['ax'] for o in out))); R = int(np.ceil(max(o['px'].shape[1] - o['ax'] for o in out)))
  T = int(np.ceil(max(o['ay'] for o in out))); B = int(np.ceil(max(o['px'].shape[0] - o['ay'] for o in out)))
  cw, ch = L + R, T + B
  strip = Image.new('RGBA', (cw * len(out), ch), (0, 0, 0, 0))
  boxes = []
  for o in out:
    ys, xs = np.nonzero(o['px'][..., 3])
    boxes.append([round(xs.min() - o['ax']), round(ys.min() - o['ay']), round(xs.max() + 1 - o['ax']), round(ys.max() + 1 - o['ay'])])
  for i, o in enumerate(out):
    strip.alpha_composite(Image.fromarray(o['px']), (i * cw + int(round(L - o['ax'])), int(round(T - o['ay']))))
  return strip, dict(cw=cw, ch=ch, ax=L, ay=T, box=boxes)


def main():
  os.makedirs(OUT, exist_ok=True); os.makedirs(BG, exist_ok=True)
  meta = {}
  for sid, (fn, h, poses, *fit) in SHEETS.items():
    p = os.path.join(RAW, fn)
    if not os.path.exists(p): continue
    strip, m = sheet(p, h, ' '.join(fit))
    strip.quantize(colors=256 if 'fine' in fit else 128, method=Image.FASTOCTREE, dither=Image.Dither.NONE).save(os.path.join(OUT, sid + '.png'), optimize=True)
    m['poses'] = poses; m['scale'] = 1 / ST
    meta[sid] = m
    print(sid, strip.size)
  ico = os.path.join(ROOT, 'assets', 'icons'); os.makedirs(ico, exist_ok=True)
  for sid, names in ICONS.items():
    p = os.path.join(RAW, sid + '.webp')
    if os.path.exists(p): icons(p, names, ico)
  app = os.path.join(RAW, 'app-icon.webp')   # App-Symbol → icons/ (Home-Bildschirm, Manifest)
  if os.path.exists(app):
    im = Image.open(app).convert('RGB'); idir = os.path.join(ROOT, 'icons')
    for fn, px in (('icon-512.png', 512), ('icon-192.png', 192), ('apple-touch-icon.png', 180)):
      im.resize((px, px), Image.LANCZOS).save(os.path.join(idir, fn), optimize=True)
    bgc = tuple(int(v) for v in np.median(np.array(im)[:20, :20].reshape(-1, 3), 0))
    mk = Image.new('RGB', (512, 512), bgc); mk.paste(im.resize((420, 420), Image.LANCZOS), (46, 46))
    mk.save(os.path.join(idir, 'icon-maskable-512.png'), optimize=True)
    print('app-icon')
  backs = {}
  for bid, (fn, ground) in BACKS.items():
    p = os.path.join(RAW, fn)
    if not os.path.exists(p): continue
    im = Image.open(p).convert('RGB')
    if im.width > 1280: im = im.resize((1280, round(im.height * 1280 / im.width)), Image.LANCZOS)
    im.save(os.path.join(BG, bid + '.jpg'), quality=82, optimize=True)
    backs[bid] = dict(w=im.width, h=im.height, ground=ground)
    print(bid, im.size)
  with open(os.path.join(ROOT, 'js', 'config', 'art.js'), 'w') as f:
    f.write('// Erzeugt von tools/sprites.py – nicht von Hand ändern.\n')
    f.write('export const ART_SPRITES = ' + json.dumps(meta, separators=(',', ':')) + ';\n')
    f.write('export const ART_BACKS = ' + json.dumps(backs, separators=(',', ':')) + ';\n')
    have = sorted(n[:-4] for n in os.listdir(ico) if n.endswith('.png'))
    f.write('export const ART_ICONS = ' + json.dumps(have, separators=(',', ':')) + ';\n')


if __name__ == '__main__':
  main()

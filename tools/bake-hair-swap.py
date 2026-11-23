# Bake a portrait head from one painting's face and another's hair (Alix: Bel's face, Linnet's hair in gold).
# Writes worlds/hamptons/art/people/<out>-face.webp + -face-mask.png, and copies the face donor's walk sheet.
# Usage: python3 tools/bake-hair-swap.py <face> <hair> <out> '<colour>' [debug.png] [--mirror]
#   Alix:    Bel Linnet BelGold '#e8c98a'      Harper:  Evie Evie EvieBlonde '#d9bc84'
#   Coco:    Phoebe Evie PhoebeChestnut '#6e4430' --mirror --sleek      Celeste: Widow Phoebe WidowDown '#3a2622'
import sys, json, shutil, numpy as np, cv2
from PIL import Image
D = 'worlds/hamptons/art/people'
args = [a for a in sys.argv[1:] if not a.startswith('--')]; mirror = '--mirror' in sys.argv; sleek = '--sleek' in sys.argv
face_src, hair_src, out, gold = args[:4]
dbg = args[4] if len(args) > 4 else None
def load(n): return np.array(Image.open(f'{D}/{n}-face.webp').convert('RGB')), np.array(Image.open(f'{D}/{n}-face-mask.png').convert('L')) // 40
F, FL = load(face_src); Hh, HL = load(hair_src)
if mirror: Hh, HL = np.ascontiguousarray(Hh[:, ::-1]), np.ascontiguousarray(HL[:, ::-1])
H, W = FL.shape
def interior(L):
    m = np.zeros(L.shape, bool)
    for y in range(120, 300):
        xs = np.where(L[y, 90:270] == 1)[0]
        if len(xs): m[y, 90 + xs[0]: 90 + xs[-1] + 1] = True
    return cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)).astype(bool)
def smooth_interior(L):
    rows = {}
    for y in range(120, 300):
        xs = np.where(L[y, 90:270] == 1)[0]
        if len(xs): rows[y] = (90 + xs[0], 90 + xs[-1])
    ys = sorted(rows); A = np.array([rows[y][0] for y in ys], float); B = np.array([rows[y][1] for y in ys], float)
    k = np.ones(11) / 11; A = np.convolve(np.pad(A, 5, mode='edge'), k, 'valid'); B = np.convolve(np.pad(B, 5, mode='edge'), k, 'valid')
    c = (A + B) / 2; w = (B - A) / 2
    w235 = next((w[i] for i, y in enumerate(ys) if y >= 235), w[-1])
    for i, y in enumerate(ys):   # below the cheekbones the face narrows to a soft chin
        if y > 235: w[i] = min(w[i], w[i - 1], w235 * (1 - (y - 235) / 100.0) ** .7)
    m = np.zeros(L.shape, bool)
    for i, y in enumerate(ys): m[y, int(c[i] - w[i]): int(c[i] + w[i]) + 1] = True
    return m
fi, hi = smooth_interior(FL), smooth_interior(HL)
yy0, xx0 = np.mgrid[0:H, 0:W]
hi = hi & (np.abs(xx0 - 182) < 50) & (yy0 >= 150) & (yy0 < 292)   # a face is only so wide; stray skin labels don't count
# --- the hair matte, by GrabCut: sure hair at the crown and beside the face, sure background at the edges and in the sky
gc = np.full((H, W), cv2.GC_PR_BGD, np.uint8)
yy, xx = np.mgrid[0:H, 0:W]; cx = 182
env = np.where(yy < 205, ((xx - cx) / 104.0) ** 2 + ((yy - 205) / 112.0) ** 2 < 1, np.abs(xx - cx) < 118)
gc[env] = cv2.GC_PR_FGD
gc[~env] = cv2.GC_BGD
gc[hi] = cv2.GC_BGD
painted = (HL != 0) & (HL != 1)   # seeds only where the painting has something, never on its background
gc[(((xx - cx) / 74.0) ** 2 + ((yy - 205) / 104.0) ** 2 < 1) & (yy < 150) & ~hi & painted] = cv2.GC_FGD   # the crown, head-shaped
crown = (yy > 108) & (yy < 140) & (np.abs(xx - cx) < 26) & painted   # the parting: surely hair
hmean = np.median(Hh[crown].reshape(-1, 3), 0)
hdist = np.abs(Hh.astype(np.float32) - hmean).sum(-1)
gc[(((xx - cx) / 74.0) ** 2 + ((yy - 205) / 104.0) ** 2 < 1) & (yy < 150) & ~hi & painted & (hdist > 80)] = cv2.GC_PR_FGD   # crown seeds only where it's hair-coloured
side = (yy > 190) & (yy < 280) & (np.abs(xx - cx) > 56) & (np.abs(xx - cx) < 76) & painted & (hdist < 48)
gc[side] = cv2.GC_FGD
garment = (HL == 3) | (HL == 4)
gc[garment] = cv2.GC_PR_BGD
gc[garment & (hdist > 95)] = cv2.GC_BGD   # clothes that aren't hair-coloured are never hair
bgm, fgm = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
cv2.grabCut(Hh, gc, None, bgm, fgm, 6, cv2.GC_INIT_WITH_MASK)
hair = ((gc == cv2.GC_FGD) | (gc == cv2.GC_PR_FGD)) & ~hi
# long hair below the chin: follow its colour down from the jaw, strand by strand (it often sits on a
# background of much the same colour, where GrabCut gives up)
from collections import deque
q = deque(zip(*np.where(hair & (yy > 250) & (yy < 280) & (np.abs(xx - cx) > 46))))
seen = hair.copy()
while q:
    y, x = q.popleft()
    for dy, dx in ((1, 0), (0, 1), (0, -1), (-1, 0)):
        ny, nx = y + dy, x + dx
        if not (250 < ny < H and 0 <= nx < W) or seen[ny, nx] or not env[ny, nx] or hi[ny, nx]: continue
        if abs(nx - cx) < 30 and ny > 300: continue
        if hdist[ny, nx] > 85 or np.abs(Hh[ny, nx].astype(int) - Hh[y, x].astype(int)).sum() > 55: continue
        if garment[ny, nx] and hdist[ny, nx] > 60: continue
        seen[ny, nx] = True; q.append((ny, nx))
hair = seen & ~((np.abs(xx - cx) > 58) & (hdist > 120))   # out at the edges, only what is hair-coloured (no window frames, walls)
n, lab, stats, _ = cv2.connectedComponentsWithStats(hair.astype(np.uint8), 4)
if n > 1: big = 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA]); hair = lab == big
hair = cv2.morphologyEx(hair.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)).astype(bool)
top = cv2.morphologyEx(hair.astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25))).astype(bool)
hair = np.where(yy < 170, top, hair)   # a rounded crown, no corners
hair = cv2.morphologyEx(hair.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8)).astype(bool)
edge = 104 + 9 * np.sin(yy / 23.0) + 5 * np.sin(yy / 9.0 + 1.3) - np.clip(yy - 400, 0, None) * .25
sil = np.clip((edge - np.abs(xx - cx)) / 10.0, 0, 1) * np.clip((478 - yy) / 26.0, 0, 1)
hair = hair & (sil > 0) & np.where(yy < 205, ((xx - cx) / 100.0) ** 2 + ((yy - 205) / 110.0) ** 2 < 1, True)
alpha = cv2.GaussianBlur(hair.astype(np.float32), (5, 5), 1.2) * np.where(yy > 280, sil, 1)
# --- recolour to gold by lightness, stretching dark hair's narrow range so it keeps highlights and depth
lab_h = cv2.cvtColor(Hh, cv2.COLOR_RGB2LAB).astype(np.float32)
Lh = lab_h[..., 0]; lo, hi_ = np.percentile(Lh[hair], 3), np.percentile(Lh[hair], 99)
t = np.clip((Lh - lo) / max(1, hi_ - lo), 0, 1)
g = np.array(Image.new('RGB', (1, 1), gold)).reshape(3).astype(np.float32)
glab = cv2.cvtColor(g.reshape(1, 1, 3).astype(np.uint8), cv2.COLOR_RGB2LAB).astype(np.float32).reshape(3)
newL = glab[0] * (.56 + .7 * t ** .85)            # the colour's own lightness, from shadow to shine
recol = np.dstack([newL, 128 + (glab[1] - 128) * .8 + (1 - t) * 7, np.full_like(newL, 128 + (glab[2] - 128) * (.62 + (1 - t) * .3))])
gold_rgb = cv2.cvtColor(np.clip(recol, 0, 255).astype(np.uint8), cv2.COLOR_LAB2RGB).astype(np.float32)
if sleek:   # smooth the waves into long straight strands, with a glossy band of light across the crown
    gold_rgb = cv2.GaussianBlur(gold_rgb, (1, 0), sigmaX=.1, sigmaY=7) * .75 + cv2.bilateralFilter(gold_rgb, 7, 30, 5) * .25
    shine = np.exp(-((yy - 150 - np.abs(xx - cx) * .55) / 14.0) ** 2) * (np.abs(xx - cx) < 95)
    gold_rgb = gold_rgb + shine[..., None] * 45
# --- the canvas: the face painting's own background with its hair painted out, then the new hair, then the face
bgmask = ((FL != 0) & ~fi).astype(np.uint8) * 255
known = cv2.dilate(bgmask, np.ones((7, 7), np.uint8)) == 0
base = F.astype(np.float32).copy()
for y in range(H):   # the sky and the lake carry on across where the old hair was, row by row
    ks = np.where(known[y] & ((np.abs(np.arange(W) - cx) > 150) | (y > 330)))[0]   # sky from away from the old halo
    if len(ks) < 2: base[y] = base[y - 1] if y else base[y]; continue
    miss = np.where(~known[y] | ((np.abs(np.arange(W) - cx) <= 150) & (y <= 330)))[0]
    for c in range(3): base[y, miss, c] = np.interp(miss, ks, F[y, ks, c].astype(np.float32))
fillm = ~known | ((np.abs(xx - cx) <= 150) & (yy <= 330)); blurred = cv2.GaussianBlur(base, (0, 0), 9)
ramp = np.where(~known, 1.0, np.clip((165 - np.abs(xx - cx)) / 30.0, 0, 1) * (yy <= 330))[..., None]   # feathered into the real sky
base = base * (1 - ramp) + blurred * ramp
layer, la = gold_rgb.copy(), alpha.copy()
for y in range(120, 300):   # mirror the strands either side across the space where her face was
    xs = np.where(hi[y])[0]
    if not len(xs): continue
    a0, b0 = xs[0], xs[-1]
    for x in range(a0, b0 + 1):
        src = 2 * a0 - x - 1 if x < cx else 2 * b0 - x + 1
        src = int(np.clip(src, 0, W - 1)); layer[y, x] = gold_rgb[y, src]; la[y, x] = 1.0
outimg = base * (1 - la[..., None]) + layer * la[..., None]
fb = (fi & (FL != 0)).astype(np.float32)
fb = cv2.GaussianBlur(cv2.erode(fb, np.ones((3, 3), np.uint8)), (7, 7), 1.6)[..., None]
outimg = outimg * (1 - fb) + F.astype(np.float32) * fb
hair = hair | hi
# the neck below the face, from the face painting
neck = (FL == 1) & (yy >= 280) & (np.abs(xx - cx) < 30); outimg[neck] = F[neck]
O = np.clip(outimg, 0, 255).astype(np.uint8)

hairM = cv2.dilate(cv2.morphologyEx(hair.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8)), np.ones((3, 3), np.uint8)).astype(bool) & (alpha > .08)
M = np.zeros((H, W), np.uint8); M[hairM] = 2; fbm = fi & (FL != 0) & ((yy < 284) | (FL == 1)); M[fbm] = FL[fbm]; M[(FL == 1) & neck] = 1
# hair edges keep their own colour and carry transparency, so they sit cleanly over any clothes
A = np.full((H, W), 255, np.uint8)
edgepx = hairM & (la < .98) & ~(fi & (FL != 0))
O2 = O.copy(); O2[edgepx] = np.clip(layer[edgepx], 0, 255).astype(np.uint8)
A[edgepx] = np.clip(la[edgepx] * 255 * 1.15, 0, 255).astype(np.uint8)
Image.fromarray(np.dstack([O2, A])).save(f'{D}/{out}-face.webp', quality=92, exact=True)
Image.fromarray(M * 40).save(f'{D}/{out}-face-mask.png', optimize=True)
for k in ['walk.webp', 'walk-mask.png']: shutil.copy(f'{D}/{face_src}-{k}', f'{D}/{out}-{k}')
meta = json.load(open(f'{D}/people.json')); meta[out] = {**meta[face_src], 'hair': 'long', 'bakedHair': True}; json.dump(meta, open(f'{D}/people.json', 'w'))
if dbg: Image.fromarray(np.hstack([O, (np.dstack([hair] * 3) * 255).astype(np.uint8)])).save(dbg)
print('baked', out, 'hair px', int(hair.sum()))

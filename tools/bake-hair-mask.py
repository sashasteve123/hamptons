# GLAM: find the hair in a painted face whose mask calls it 'keep' (as it calls the room behind), so the salon can dye it
# and pin it up at run time. Writes worlds/hamptons/art/people/<name>-face-hairmask.png (white: hair), nothing else.
# Usage: python3 tools/bake-hair-mask.py <name> [--long] [debug.png]
#   seeds: the crown's colour round the face, inside a head-shaped dome; GrabCut settles the edge; long hair (--long) is
#   followed down past the jaw as far as it stays hair-coloured.
import sys, numpy as np, cv2
from PIL import Image
from collections import deque
D = 'worlds/hamptons/art/people'
args = [a for a in sys.argv[1:] if not a.startswith('--')]; name = args[0]; dbg = args[1] if len(args) > 1 else None; long_ = '--long' in sys.argv
im = np.array(Image.open(f'{D}/{name}-face.webp').convert('RGB')); L = np.array(Image.open(f'{D}/{name}-face-mask.png').convert('L')) // 40
H, W = L.shape; SKIN, KEEP = 1, 5
ys, xs = np.where(L[150:260, 60:W - 60] == SKIN); cx = int(round(xs.mean() + 60))
rows = {}; top = H; fw = 40
for y in range(290):
    r = np.where(L[y, max(0, cx - 110):cx + 110] == SKIN)[0]
    if len(r): rows[y] = (r[0] + cx - 110, r[-1] + cx - 110); top = min(top, y); fw = max(fw, (r[-1] - r[0]) / 2) if 170 < y < 235 else fw
yy, xx = np.mgrid[0:H, 0:W]
crown = np.zeros((H, W), bool); crown[top - 34:top - 4, cx - 30:cx + 30] = True; crown &= (L == KEEP) | (L == 2)
ac = im[crown].mean(0); dist = np.abs(im.astype(int) - ac).sum(-1)
face = np.zeros((H, W), bool)
for y, (a, b) in rows.items(): face[y, a - 1:b + 2] = True
ecy, rx = top + 64, fw + 40
dome = np.where(yy < ecy, ((xx - cx) / rx) ** 2 + ((yy - ecy) / 104.0) ** 2 < 1, (np.abs(xx - cx) < rx - (yy - ecy) * .45) & (yy < 290))
if long_: dome |= (yy >= ecy) & (np.abs(xx - cx) < rx + 30) & (yy < 470)
gc = np.full((H, W), cv2.GC_BGD, np.uint8)
gc[dome] = cv2.GC_PR_BGD
gc[dome & (dist < 120)] = cv2.GC_PR_FGD
sure = cv2.erode((crown & (dist < 70)).astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
gc[sure] = cv2.GC_FGD
gc[face] = cv2.GC_BGD; gc[(L == 3) | (L == 4)] = cv2.GC_BGD; gc[L == SKIN] = cv2.GC_BGD
bg, fg = np.zeros((1, 65)), np.zeros((1, 65))
cv2.grabCut(im, gc, None, bg, fg, 8, cv2.GC_INIT_WITH_MASK)
hair = ((gc == cv2.GC_FGD) | (gc == cv2.GC_PR_FGD)) & ~face & (L != SKIN)
# connected to the crown
n, lab, st, _ = cv2.connectedComponentsWithStats(hair.astype(np.uint8), 4)
keep = set(np.unique(lab[sure & hair])) - {0}
hair = np.isin(lab, list(keep)) if keep else hair
hair = cv2.morphologyEx(hair.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
hair = cv2.morphologyEx(hair, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)).astype(bool) & ~face & (L != SKIN)
Image.fromarray((hair * 255).astype(np.uint8)).save(f'{D}/{name}-face-hairmask.png', optimize=True)
if dbg:
    v = im.copy(); v[hair] = (v[hair] * .35 + np.array([255, 0, 255]) * .65).astype(np.uint8); Image.fromarray(np.hstack([im, v])).save(dbg)
print('hair mask', name, int(hair.sum()))

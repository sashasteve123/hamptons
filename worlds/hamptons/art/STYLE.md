# The look

**Saturated, colourful, hazy, romantic.** Glossy, glamorous summer, not cosy farm. Money should be
visible: shingled houses with roses, hydrangeas, striped lawns, pools, boats, white tents at night.

## Light

- Afternoons are warm and slightly overexposed; golden hour turns everything amber and rose.
- Nights are deep blue-violet with warm pools of light: street lamps, lit windows, tents, neon.
- A soft bloom and haze over everything, warmest at the top of the frame, and a gentle vignette.

## People

- Painted faces and hair from the Moors artifact's people; slim, elegant generated bodies in modern
  summer clothes, softened slightly so they sit with the painted heads.
- **Alix is the prettiest**: Bel's face with long honey-gold waves, a ring of golden light (never over
  her face), sparkles in her portrait.
- Clothes are drawn as worn: hemlines, trousers, shorts, bikinis and one-pieces, men in jackets.
- Ask "does this look nice?" at full size, not only at sprite size.

## Portraits

Painterly illustration, between a cosy farming-sim portrait and fashion illustration: soft coloured
outlines (never black), luminous skin, rosy cheeks, clear eyes with catchlights, no unibrows, slim
faces. A hazy, sunlit pastel background with a little bokeh.

### Making your own

1. `node tools/portrait-prompts.mjs hamptons > worlds/hamptons/art/portrait-prompts.md` writes a
   prompt per core character from their data (skin, hair, eyes, day outfit) in this style.
2. Paint or generate one at 1000x1200 (5:6), shoulders up, the face in the upper half.
3. Save it as `worlds/hamptons/art/portraits/<id>.png` (or .jpg/.webp), e.g. `alix.png`.
4. `npm run build`. It replaces the restyled portrait in dialogue, the cast panel, the closet and the
   HUD, with the game's summer haze laid over it so it sits with the rest.

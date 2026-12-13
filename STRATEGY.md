# Strategy

## The joke reads at thumbnail size
The cat is the largest shape in the frame, orange against a deep teal oval
rug and a warm cream wall, with a dark silhouette pass behind the head, body
and ears so the outline stays crisp when the image is shrunk. Big round eyes
stare straight at the camera, ears are upright, the tail curls neatly around
the base: the pose says "perfectly composed, nothing to see here". The wooden
sign in the foreground carries the only text, NOT GUILTY, in large block
letters drawn pixel by pixel.

## Pose versus evidence
The comedy is the contrast between that composed pose and the evidence
arranged around it. To the cat's right, a blue vase lies smashed into bold
triangular shards with white glaze highlights, soil mounded and speckled
across the rug, and pink flowers fallen face-up in the dirt. The cat does
not look at any of it.

## Specific gags, not generic mess
Three small details convict the cat: a single green leaf stuck on top of its
head, a trail of muddy pawprints leading from the broken vase across the
front of the rug, and one front paw still brown with soil smeared up the leg
while the other paw is clean white. Each clue is a separate, legible shape,
so the story assembles itself without any caption beyond the sign.

## One-frame composition
Everything happens in a single room corner: cream wall with wainscot and
baseboard, brown plank floor, one oval rug holding cat, vase, pawprints and
sign. The cat sits left of centre, the wreckage balances it on the right,
the pawprint trail runs along the foreground, and the sign anchors the
bottom. Nothing competes with the two main actors.

## Craft
The scene is drawn entirely with flat-shape helpers (rectangles, ellipses,
polygons, thick lines, rounded rectangles) into an RGBA pixel buffer,
supersampled and downsampled for clean edges, then encoded by a hand-written
PNG writer using only Node.js built-ins. The output is deterministic: no
randomness, dates, network or external assets, so every run produces the
same picture.

Validation: ran main.ts twice from a foreign cwd; entry.png byte-identical both runs (39,199 bytes, 1024x1024), scene viewed and readable at thumbnail size.

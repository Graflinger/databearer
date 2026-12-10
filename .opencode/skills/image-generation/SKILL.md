---
name: image-generation
description: Guides databearer blog image generation with Azure MAI/FLUX, generated-images outputs, and wiring images into frontend blog post frontmatter.
compatibility: opencode
metadata:
  project: databearer
  area: image-generation
---

# Databearer image generation skill

## When to use this skill

Use this skill when the user asks to generate, regenerate, test, or wire blog
card/header images, especially for files under:

- `image-generation/`
- `generated-images/`
- `frontend/src/images/blog_card_images/`
- `frontend/src/posts/<year>/*.md` image frontmatter

If the user also asks to edit a blog post, combine this with the
`frontend-page` skill.

## Current working setup

Primary provider:

- Provider adapter: `azure_mai_images`
- Model: `MAI-Image-2.5`
- Auth mode: `azure_cli`
- Endpoint route: `/mai/v1/images/generations?api-version=preview`

Tracked blog card images are expected to be `1408x800`. Azure MAI rejects
native `1408x800` because it exceeds the max pixel count. Generate at the
supported near-16:9 size:

```bash
--width 1366 --height 768
```

The service may normalize the saved PNG to `1360x768`. After generation,
resize/crop to `1408x800` before wiring into the frontend.

## Generate a blog image

Run commands from `image-generation/`:

```bash
python generate.py \
  --provider azure_mai_images \
  --auth-mode azure_cli \
  --model MAI-Image-2.5 \
  --width 1366 \
  --height 768 \
  --prompt "Blog card illustration of <scene>, comfy realistic anime style, hand-painted anime background art, soft warm light, full-bleed, no border, no margin, no white bar, no text, no logos, wide 16:9 composition" \
  --out my-post-image
```

The image is written to:

```text
generated-images/my-post-image.png
```

Resize/crop the generated image to the frontend standard:

```bash
python - <<'PY'
from pathlib import Path
from PIL import Image

src = Path('../generated-images/my-post-image.png')
dst = Path('../generated-images/my-post-image-1408x800.png')
target_w, target_h = 1408, 800

with Image.open(src) as img:
    img = img.convert('RGB')
    scale = max(target_w / img.width, target_h / img.height)
    resized = img.resize(
        (round(img.width * scale), round(img.height * scale)),
        Image.Resampling.LANCZOS,
    )
    left = (resized.width - target_w) // 2
    top = (resized.height - target_h) // 2
    resized.crop((left, top, left + target_w, top + target_h)).save(dst)
print(dst)
PY
```

If auth fails, check:

```bash
az account show
```

If not logged in, ask the user to run:

```bash
az login
```

Do not ask the user to paste API keys into chat. If a key appears in chat,
recommend rotating it.

## Wire image into the frontend

1. Copy the resized `1408x800` image to the year-specific frontend image folder:

   ```bash
   cp ../generated-images/my-post-image-1408x800.png \
      ../frontend/src/images/blog_card_images/<year>/my-post-image.png
   ```

2. Update the post frontmatter:

   ```yaml
   image: "/images/blog_card_images/<year>/my-post-image.png"
   imageAlt: "Description of what the image shows" # empty only if decorative
   imageText: "Visible editorial image caption (KI-generiert)"
   # socialImage: "/images/blog_card_images/<year>/my-post-social.png"
   # socialImageAlt: "Description of the social preview image"
   ```

   **Mandatory AI label:** Every AI-generated image's `imageText` caption MUST
   end with ` (KI-generiert)` (no `"KI-generiertes Symbolbild:"` prefix and no
   period before the parenthesis; enforced by
   `frontend/tests/post-image-captions.test.js`).

3. Verify the copied image:

   ```bash
   python - <<'PY'
   from pathlib import Path
   from PIL import Image
   path = Path('../frontend/src/images/blog_card_images/<year>/my-post-image.png')
   print(path.exists(), path.stat().st_size)
   with Image.open(path) as img:
       print(img.format, img.size, img.mode)
   PY
   ```

4. Run the [checks](../../../docs/seo.md#checks) from `frontend/`:
   `npm test -- --runInBand`, `npm run lint`, `npm run build`,
   `npm run test:seo-output`. Inspect the hero and card rendering on mobile and
   desktop. Checks do not authorize publication or deployment.

### Responsive delivery and metadata (summary)

The details are in [Images](../../../docs/seo.md#images). In short:

- Keep the curated source under `frontend/src/images/`, and reference it as a local
  `/images/...` path with the exact letter case. A wrong path or case fails the build
  with a clear `Image not found` error. Unused files are never processed.
- The build creates WebP plus JPEG/PNG variants in the ignored
  `_site/assets/images/`. Never commit them or hand-write their hashed URLs.
- Cards are decorative. `imageAlt` (and optional `socialImageAlt` for a separate
  `socialImage`) should describe the image, not repeat the caption. When no alt is
  set, `og:image:alt` is omitted. Pages without an image use the brand preview with
  alt `Databearer-Logo`.
- Image generation with Azure is a separate authoring step. The frontend build never
  fetches images. JSON Feed keeps the original `image` URL, and `_image_alt` there is
  `imageText` ([Feeds](../../../docs/seo.md#feeds)).

## Prompt guidance

### House style: comfy realistic anime

Every Databearer card image uses the same default look: **comfy realistic anime
style**. Only deviate if the user explicitly asks for another style for a post.

- Hand-painted anime look with realistic proportions, believable architecture,
  landscapes, animals, and objects (in the spirit of modern anime films'
  background art), not chibi, not exaggerated characters, not photorealistic,
  not 3D render.
- Comfy, calm atmosphere: soft warm light, gentle colours, cosy everyday details,
  and breathing room in the composition.
- People are optional and small in the scene; the focus is the scene, visual
  metaphor, or quiet story moment—including an occasional calm, realistically
  painted brown bear as a subtle Databearer nod—not a human character portrait
  or a cartoony mascot.
- Always put this style phrase into the prompt:
  `comfy realistic anime style, hand-painted anime background art, realistic
  proportions and details, soft warm light, calm cosy atmosphere`.

### Concept, variety, and mood

- **Illustrate the thesis or tension, not just the topic noun.** Before writing
  a prompt, identify what the article's core argument, twist, or mechanism is.
  Prefer scenes that work *between the lines* over literal stock-photo-style
  depictions of the subject matter.
  - Good house benchmarks: `2024/rekordsteuern.png` (a brown bear sitting calmly
    by a steadily flowing river looking up at passing birds—quietly conveying
    "don't get distracted by shiny headlines while the baseline simply flows"),
    `2024/deutschlandkrankermann.png` (one bare gnarled tree surrounded by a
    healthy green forest), and `2024/deutschlandschuldenbesseralsgedacht.png`
    (a canyon dam holding a calm reservoir with an eagle overhead).
- **Avoid repetitive infrastructure landscapes.** Do **not** default to yet
  another green-hills-with-wind-turbines-and-solar-panels panorama for every
  energy post. Check the last 3–5 images in
  `frontend/src/images/blog_card_images/<year>/` before picking a motif so
  consecutive cards vary in subject, framing, setting, and colour palette.
- **Pick deliberately from a mix of visual angles** (all rendered in the comfy
  realistic anime house style):
  1. **Visual metaphor / between-the-lines scene (preferred default for
     analytical, debunking, or mechanism posts):** Nature, water, weather,
     craft, architecture, or everyday physical analogies that embody the
     finding—for example a river sluice setting the water level while a light
     breeze ripples the surface, a heavy brass pendulum setting the tempo in a
     quiet workshop while paper wind chimes stir by the window, or jars of warm
     trapped evening light glowing on a wooden porch shelf.
  2. **Subtle Databearer bear motif (occasional recurring signature):** A calm,
     naturalistic brown bear quietly observing or interacting with the scene's
     metaphor. Keep the bear realistic and un-anthropomorphised (no clothes, no
     signs, no exaggerated expressions).
  3. **Everyday, interior, or close-up scenes:** A cosy workshop, harbour,
     greenhouse, rooftop garden, courtyard, or railway detail that grounds an
     economic or technical topic without defaulting to a wide aerial landscape.
  4. **Literal real-world infrastructure or landscape (use sparingly):** Only
     when the physical setting brings a genuinely fresh perspective or has not
     appeared in recent posts.
- **Still no data clichés:** Do **not** add numbers, charts, graphs, dashboards,
  holograms, documents, speech bubbles, data overlays, or abstract digital
  effects unless the user explicitly asks for them.
- **Pitch 2–3 concepts before generating:** Unless the user has already chosen a
  specific scene, briefly propose 2–3 distinct motif ideas (at least one
  metaphorical / between-the-lines) before calling `generate.py`, so the user
  can pick or steer the direction before tokens and iterations are spent.
- **Mood and lighting:** Match the story's tone within the comfy style—bright,
  warm, open light for encouraging findings; quieter, overcast, misty, or
  twilight tones for sober or critical posts, staying calm rather than dramatic.
- **Captions and alt text for metaphors:** Keep `imageAlt` descriptive of what
  is literally depicted in the illustration; `imageText` can carry the editorial
  takeaway or gently connect the metaphor to the post and **must always end with
  `(KI-generiert)`** for AI-generated images.

### Always include

- `no text, no logos, no numbers, no charts, no diagrams, no documents, no data
  visualizations` unless those elements are explicitly requested.
- `full-bleed`, `image content must fill the entire frame edge to edge`,
  `no border`, `no margin`, `no padding`, `no white bar`, and `no empty band at
  the bottom`.
- `wide 16:9 composition`.

### Prompt template

```text
Editorial blog card illustration conveying <core idea or visual metaphor>:
<concrete visual scene with clear focal subject>, <setting, time of day,
lighting>, <mood>, comfy realistic anime style, hand-painted anime background
art, realistic proportions and details, soft warm light, calm cosy atmosphere,
wide 16:9 composition, full-bleed image content filling the entire frame edge to
edge, no border, no margin, no padding, no white bar, no empty band at the
bottom, no text, no logos, no numbers, no charts, no diagrams, no documents, no
data visualizations
```

Example prompt (metaphorical / between-the-lines — "price level vs. wind/solar ripples"):

```text
Editorial blog card illustration conveying a quiet visual metaphor of a steady
level set by one force while a gentle breeze stirs the surface: a stone river
sluice gate in a sunlit Central European valley holding back a calm turquoise
canal while soft gusts of wind ripple the water and sway reeds along the bank,
warm late afternoon light, calm thoughtful mood, comfy realistic anime style,
hand-painted anime background art, realistic proportions and details, soft warm
light, calm cosy atmosphere, wide 16:9 composition, full-bleed image content
filling the entire frame edge to edge, no border, no margin, no padding, no
white bar, no empty band at the bottom, no text, no logos, no numbers, no
charts, no diagrams, no documents, no data visualizations
```

Example prompt (cozy interior / subtle metaphor — "setting the tempo"):

```text
Editorial blog card illustration conveying a quiet visual metaphor of one heavy
force setting the tempo while lighter forces move gently around it: a warm
wooden workshop table by an open window with a classic brass metronome and a
glowing oil lamp in the foreground while delicate paper pinwheels and lace
curtains flutter softly in the sunlit breeze outside overlooking tiled German
rooftops, golden afternoon light, calm curious mood, comfy realistic anime
style, hand-painted anime background art, realistic proportions and details,
soft warm light, calm cosy atmosphere, wide 16:9 composition, full-bleed image
content filling the entire frame edge to edge, no border, no margin, no padding,
no white bar, no empty band at the bottom, no text, no logos, no numbers, no
charts, no diagrams, no documents, no data visualizations
```

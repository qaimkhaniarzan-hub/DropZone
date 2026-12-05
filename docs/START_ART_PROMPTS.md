# Start-screen art slots

The start cards no longer use the live 3D orbit scene or the boot console. They
use drop-in photographic art with a dark gradient fallback. Nothing is required
for the game to run: if an image is missing, the card stays on its gradient.

Drop finished **JPEG** files here, using these exact names:

| File | Where it appears | Ratio / size |
| --- | --- | --- |
| `assets/images/ui/title_screen.jpg` | Title card background | 16:9, 1920×1080 or larger |
| `assets/images/ui/theme_screen.jpg` | “Bounce Back” theme page | 16:9, 1920×1080 |
| `assets/images/ui/controls_screen.jpg` | Control-scheme card | 16:9, 1920×1080 |
| `assets/images/ui/briefing_screen.jpg` | Handler briefing fallback | 16:9, 1920×1080 |

Keep the important subject off the centre-left where the copy sits, and keep
the image dark enough that white text reads. The CSS applies a vignette and
darkens the controls/briefing art automatically. No text, logos, UI or
watermarks in the image.

## Prompt 1 — title card

```text
Cinematic photoreal desert at blue-hour sunset, a matte-black C-17 transport
aircraft flying low over a red-rock mesa, dust and heat shimmer trailing from
its wings, a tiny armoured buggy racing along a dirt road below, distant
floodlit military facility on the horizon. Wide 16:9 composition, subject on
the right third, large dark negative space on the left for a title. Anamorphic
lens, subtle film grain, warm amber highlights and deep teal shadows, no text,
no logos, no UI, no watermark. Shot on 35mm, high detail, dramatic scale.
```

## Prompt 2 — Bounce Back theme page

```text
Photoreal cinematic image about a comeback: a battered desert buggy flipped on
its roof in the foreground, tyre tracks carving a loop through red dust, the
driver already standing and pointing toward a distant sunrise ridge, a C-17
silhouette climbing away beyond the mesa. Hopeful, gritty, warm sunrise light,
dust in the air, shallow depth of field. Wide 16:9, subject on the right, dark
sky and open ground on the left for copy. No text, no logos, no UI, no
watermark, film grain, anamorphic flare.
```

## Prompt 3 — controls card

```text
Photoreal top-down detail of a rugged off-road steering wheel and a tactical
mouse on a worn metal workbench, desert dust, faint amber cockpit light, a
folded map and dog tags at the edge. Very dark, low-contrast, shallow depth of
field so white control labels remain readable. Wide 16:9 with the objects on
the right and empty dark surface on the left. No text, no logos, no hands, no
UI, no watermark.
```

## Prompt 4 — briefing fallback

```text
Photoreal interior of a C-17 cargo bay at dusk, open rear ramp, red interior
lights, strapped crates and a desert base visible beyond the ramp, dust blowing
through the hold, cinematic anamorphic composition. Wide 16:9, dark and
low-contrast in the centre for subtitle copy, practical light pools at the
edges. No people, no text, no logos, no UI, no watermark, film grain.
```

## Replacing the art

1. Save the JPEG with the matching filename in `assets/images/ui/`.
2. Reload with a hard refresh (Ctrl+F5).
3. If the card still shows the gradient, check the browser console for a 404
   and confirm the file extension is lowercase `.jpg`.

The title, theme, controls and briefing cards all use the same slot pattern;
one image can be reused by copying it to another filename.

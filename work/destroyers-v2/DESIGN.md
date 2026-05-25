# Destroyer V2 — 13 unique designs

## Brief

User feedback (2026-05-25): "all the destroyers look the same... it is highly
dissatisfying if they all look the same. invest as much time as necessary
until you get it done."

H1-bis (the first attempt) made all 13 share the same Bugatti chassis with
PIL weapon-overlay PNGs — which made them ~95% identical. That was the
shortcut the user is now rejecting.

## V2 mandate

Each destroyer must be a **visually distinct vehicle design** reflecting
its tier (cost) and weapon type. A player browsing the shop should be
genuinely excited by each upgrade.

## Tier × weapon → visual identity

| ID | Cost | Tier | Weapon type | Visual identity |
|---|---|---|---|---|
| standard | 0 | T1 | basic | Clean blue Bugatti Chiron with white "MARK" decal — Arthur's actual car. Already approved (8.6/8.4) — keep as-is. |
| double | 200 | T1 | double shot | Twin-cannon cyan-silver sports coupe, dual hood barrels |
| hyper | 500 | T1 | rapid fire | Slim aerodynamic neon-purple hyper-roadster, pink underglow, vented hood |
| spread | 800 | T2 | shotgun spread | Wide-body orange muscle brute, multiple forward cannons fanned out |
| sniper | 1200 | T2 | precision | Stealth-recon vehicle, khaki/dark-green, long sniper barrel + scope |
| laser | 1500 | T2 | continuous laser | Chrome futuristic hovercar, white-cyan, rooftop laser emitter |
| frost | 2000 | T3 | freeze | Arctic crystal vehicle, icy-blue/white, frost rime on body, frozen plates |
| plasma | 2500 | T3 | alien plasma | Biotech alien craft, magenta/violet, glowing veins, plasma orb on roof |
| gravity | 3000 | T3 | void / gravity well | Void-black vehicle with swirling purple energy core in hood, anti-grav |
| lightning | 3500 | T4 | chain lightning | Electric gold/yellow vehicle, visible arcing electricity, Tesla coils |
| mega | 4000 | T4 | wide salvo | Armored assault vehicle, navy blue, twin missile racks on roof |
| ferrara | 4500 | T4 | fire | Ferrari-inspired red+gold race car, twin flame exhausts |
| nuke | 5000 | T4 | nuclear explosion | Military hazmat carrier, olive drab + hazard yellow, warhead mounted |

## Common constraints (all 13)

- Side-view profile
- Stylized illustrated game art (NOT photo-realistic — that crashed last time)
- Clean dark/dramatic background (we will alpha-cut + composite)
- Wheels firmly on ground (no floating wheels — previous Gemini hits)
- Roughly same body height so they slot into the same sprite cell
- One coherent "Car Destroyer" visual language: dramatic side-lighting,
  saturated jewel tones, slight cinematic vignette

## Dual-judge rubric (D1–D5)

D1 visual distinctiveness vs other destroyers (the central requirement)
D2 weapon-type reads at a glance
D3 tier/cost feels right (cheaper = friendlier, costlier = intimidating)
D4 silhouette is clean (no detached parts)
D5 fits the Car Destroyer brand (no off-tone stock-photo look)

Pass = ≥8/10 from BOTH Gemini 3.5 Flash AND Opus.

## Workflow

1. Generate 2 Gemini variants per destroyer → `raw/{id}-a.png`, `raw/{id}-b.png`
2. Judge both — Gemini multimodal_query + Opus self-assessment
3. Pick winner per destroyer → `picked/{id}.png`
4. If best < 8/10 from either judge, regenerate with adjusted prompt
5. Final batch copy to `public/destroyers/`

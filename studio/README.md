# Vibe City · 3D studio

These Python files are the editable Blender 4.5 scene sources. They create the meshes, materials, lights and orthographic cameras from scratch. The game consumes the committed WebP bakes, not the source meshes. There is no separate model download or Blender step during `npm start`, `npx` or Pages deployment.

## Reproduce the release art

From the repository root, with Python 3.11 and `uv`:

```sh
uv venv --python 3.11 /tmp/vibe-env
source /tmp/vibe-env/bin/activate
uv pip install bpy==4.5.4 numpy==1.26.4 Pillow==13.0.0 numba==0.61.2
python studio/motor.py
SAMPLES=12 python studio/motor.py rescue
python studio/venues.py
python studio/streets.py
python studio/harbor.py
python studio/quarters.py
python studio/fireball.py
python studio/neighborhood.py
SAMPLES=5 python studio/waterfront.py
```

`bpy` is Blender's headless Python distribution with Cycles. These are CPU renders; allow several minutes. The default `CACHE` is `dist/bakes`, deleted by `npm run build`. Set it to a separate directory to retain files. `OUTPUT` defaults to `city/`.

To work on an individual model and open the editable geometry, set `SAVE_BLEND=1`. For example:

```sh
export CACHE=/tmp/vibe-scenes OUTPUT=/tmp/vibe-art
SAVE_BLEND=1 python studio/venues.py 1
SAVE_BLEND=1 python studio/motor.py 1
```

Open `hq-1.blend` or `car-1-1-0.blend` from the cache in Blender. Numbering follows the district order in `city/families.js`, starting at zero, not feed order. `venues.py` and `streets.py` take optional indices 1–14; `harbor.py` supplies district 0. `motor.py` with indices renders individual signature models to the cache. Without arguments it renders all vehicles and writes the atlas. `REPACK=1 python studio/motor.py` reuses a complete cache. `SAMPLES` defaults to eight; use one for quick lighting tests.

## Layers

- `quarters.py`: closed and open storefront atlases, quiet lots, clubhouse grounds and four pairs of annexes. `harbor.py` supplies the matching pier stages. The browser caches a quarter by tier and sweeps a scaffold between the two bakes when the running count crosses a threshold.
- `fireball.py`: a standalone offline ray marcher, not a Blender fluid simulation. It integrates light and opacity through a rising, turbulent volume, then bakes 64 frames into an 8 × 8 atlas of 320 × 384 cells. Denser temporal sampling during ignition preserves the flash. The game adds the street shockwave, pulse light, debris trajectories and small continuing fires.
- `forge.py`: profile lofting, lathes, bevels, weighted normals, Principled materials, area lights, AgX, denoising, selective bloom and color grading. World coordinates are projected with the same 0.51 vertical slope as the game.
- `venues.py`: separate family landmarks, including custom tube lettering, variable façades, casino dome, cinema, clock tower, conservatory, sawtooth mill and jazz club. Drawing each landmark separately lets it grow with the running count.
- `streets.py`: streetside shops, planted courtyards, segmented palms, fountains, lamps, benches and doormen. Camera-invisible proxy volumes cast shadows and occlude light where the active headquarters will stand.
- `harbor.py` and `waterfront.py`: the lighthouse, yacht club, moorings, crates, shipping containers, breakwater, street lighting and water surface. Cycles bakes soft shadows, indirect light and reflections, rather than approximating occlusion with a full-screen blur.
- `neighborhood.py`: six town, park and industrial blocks; a four-step walk cycle in two views for each pedestrian; the patrol, ambulance, taxi and delivery atlas; and a breakaway hydrant. The game repeats the outer blocks along the coast and fades them into haze.
- `motor.py`: a 6-column atlas (three size classes × two cameras). Rows 0–14 are the family cars, row 15 the wreck, row 16 the launches and row 17 the disabled launch. Each cell is 272 × 240 pixels. The browser mirrors these two views for the other two street directions and caches zoom-specific detail levels. The `rescue` command bakes the police and medical launches in a separate two-row atlas.

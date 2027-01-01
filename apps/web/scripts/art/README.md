# Pictures of public/art

| File | Made by |
| --- | --- |
| `laptop-*`, `monitor-*`, `uplink` | modelled in `devices.py` and `objects.py` |
| the icons (`server`, `cloud`, ...) | models of `src/three/models.ts`, exported by `export.ts` and rendered by `objects.py` |
| `wallpaper*` | `render-wallpaper.mjs` |

Rendered with Blender's Cycles engine, used as a Python module (Python 3.13):

```bash
export ART_WORK=/tmp/cloudops-art          # working folder
mkdir -p $ART_WORK/out
pip install bpy pillow
npx esbuild apps/web/scripts/art/export.ts --bundle --platform=node --outfile=$ART_WORK/export.cjs && node $ART_WORK/export.cjs
# what the screens show: two 1440 x 900 captures of the dashboard, $ART_WORK/dark.png and $ART_WORK/light.png
cd apps/web/scripts/art
python devices.py laptop 1.15 110 dark light
python devices.py monitor 0.85 110 dark light
python objects.py 560 110 uplink cloud server container database shield chip bell siren layers pulse rules folder users user
python pack.py $ART_WORK/out ../../public/art
```

set -eu
export BLENDER_USER_CONFIG="$PWD/.blender-config"
export XDG_CACHE_HOME="$PWD/.blender-config"
SCRAP_MAP=frostwerk node blender/layout.mjs
blender -b --factory-startup --threads 4 --python-exit-code 1 --python blender/studio.py -- --frostwerk

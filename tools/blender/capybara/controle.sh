#!/bin/bash
# Rendu de contrôle réduit + planche (Git Bash). Sorties dans $CAPY_CTRL/ctrl.
# ctrl.sh PISTE POSES VUES PREFIX [FOURRURE] [RES] [SPP]
S=${CAPY_CTRL:-/tmp/capy}
B="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"
T=/c/Users/greg7/Documents/CLAUDE/CapibaraWolrd/tools/blender/capybara
mkdir -p $S/ctrl; W=$(cygpath -m $S/ctrl)
cd $T && "$B" -b --factory-startup --python-exit-code 1 -P construire.py -- --piste $1 --poses $2 --voxel 0.004 --fourrure ${5:-0.3} --vues $3 --res ${6:-640x640} --spp ${7:-48} --out "$W" --fmt PNG --prefix $4_ 2>&1 | grep -E "@@MES|@@POSE|Error|Traceback|File \"|line [0-9]" | grep -v HIPEW
files=""; for v in ${3//,/ }; do files="$files $W/$4_$1_$v.png"; done
"$B" -b --factory-startup -P $T/montage.py -- --out "$W/m_$4.png" --cols ${8:-2} $files 2>&1 | grep -iE "error|trace"

#!/bin/bash
S=/tmp/claude-0/-home-user/6baf35b6-edd4-5081-b216-fd84a6495f4c/scratchpad
cd /home/user/three-cities
$S/srv.sh
for t in tour cook dtest journey opts pay; do
  echo "=== $t"
  timeout 240 node $S/$t.mjs 2>&1 | grep -v "^\s*at \|^\s*'" | grep -E "errors|ERRORS|Error|lobster|cookies|pavlova|mojito|watched|notes after|done|walk |money|menu:|inspect|before|plan option|talked" | head -12
done
echo "=== fps"
timeout 200 node $S/fps.mjs 2>&1 | tail -4
echo "=== retina"
timeout 120 node $S/retina.mjs 2>&1 | tail -3

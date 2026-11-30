#!/bin/bash
# The full release test of a release candidate. Run from anywhere:  bash notes/release/release-test.sh [outDir]
# 1. builds dist/hamptons (min) and copies it to dist/_rc (the candidate: what gets published)
# 2. copies the play-tests to $OUT/rc with their URLs pointed at dist/_rc (tests use port 8765)
# 3. starts the static server on 8765 if it isn't up, and runs the suite; prints one line per test
# Takes 1-2 hours. Machine-heavy: take notes/machine.lock first (see notes/ceo.md) and delete it after.
# Reading results: "N FAIL" counts lines containing FAIL, so a "0 FAIL" summary line shows as 1; open $OUT/logs/<test>.log.
# Known flaky under load: calmscreen (veil / one text at a time), firstweek (a set piece missed in week one): rerun alone.
set -u
ROOT=/home/user/three-cities; OUT=${1:-/tmp/three-cities-release}; RC=$OUT/rc; L=$OUT/logs
mkdir -p $RC $L; cd $ROOT
node tools/build.mjs hamptons --min | tail -1 && cp -rT dist/hamptons dist/_rc || exit 1
for f in tools/tests/*.mjs; do sed 's#dist/hamptons#dist/_rc#g' $f > $RC/$(basename $f); done
curl -s -o /dev/null --max-time 2 http://127.0.0.1:8765/ || { (setsid nohup python3 -m http.server 8765 --bind 127.0.0.1 >/dev/null 2>&1 < /dev/null &); sleep 1.5; }
run() { local t=$1; shift; timeout ${TMO:-1500} node $RC/$t.mjs "$@" > $L/$t.log 2>&1; echo "$t: exit $? | $(grep -c -E 'FAIL' $L/$t.log) FAIL-lines | $(grep -c -i -E '^ERRORS|pageerror|TypeError|ReferenceError' $L/$t.log) err"; }
for t in tour cook dtest journey opts pay fps retina panels stuck home smoke3 inv lore talk firstweek calmscreen games arcs lives seatscan tidy deep invite nature days duties drive purpose; do
  [ -f $RC/$t.mjs ] && run $t 8765; done
node $RC/ease.mjs 8765 $L/ease > $L/ease.log 2>&1; echo "ease: $(grep -c FAIL $L/ease.log) FAIL-lines"
node $RC/minds.mjs 8765 > $L/minds.log 2>&1; echo "minds: $(grep -c FAIL $L/minds.log) FAIL-lines"
PORT=8765 OUT=$L node $RC/nights.mjs party > $L/nights.log 2>&1; echo "nights: $(grep -c FAIL $L/nights.log) FAIL-lines"
echo "logs in $L; candidate in dist/_rc (publish dist/_rc/artifact.html)"

#!/bin/sh
# Rebuild the tour from src/ and wrap it in the password gate.
#   LOTUS_PASS='...' ./build.sh      -> index.html (encrypted, password-protected)
# Without LOTUS_PASS only build/tour.html (unprotected, for local testing) is written.
set -e
cd "$(dirname "$0")"
mkdir -p build
{ cat src/head.html; cat src/b1.js src/b2.js src/b3.js src/b5.js src/b4.js; printf '\n</script>\n</body>\n</html>\n'; } > build/tour.html
if [ -n "$LOTUS_PASS" ]; then python3 scripts/encrypt.py build/tour.html index.html; else echo "LOTUS_PASS not set: index.html left unchanged (build/tour.html is the open build)"; fi

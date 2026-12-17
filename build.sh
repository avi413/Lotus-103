#!/bin/sh
# Rebuild index.html from the sources in src/
cd "$(dirname "$0")"
{ cat src/head.html; cat src/b1.js src/b2.js src/b3.js src/b5.js src/b4.js; printf '\n</script>\n</body>\n</html>\n'; } > index.html

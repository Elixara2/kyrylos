#!/bin/bash
# Publish the OLD K-OS (App.html). Since 1 January 2027 the main address is K-OS 2 (deploy-next.sh),
# so this writes ONLY to classic/ and web/, never to the top folder.
#
#   ./deploy.sh "commit message"
#
# What it does:
#   1. stamps a build id into the generated HTML and writes version.txt to match
#      (that pair is what makes phones/desktop auto-refresh — see the auto-update
#      block at the top of App.html's script)
#   2. injects the PWA meta/link tags that only the hosted copy needs
#   3. writes classic/ + web/, commits, pushes to GitHub Pages
#   4. re-syncs ASCEND from ../MorningRitual/index.html into ascend/ — it's hosted
#      here (not localhost:8042) specifically so it's reachable from every device,
#      not just the Mac the local dev server happens to be running on
set -e
cd "$(dirname "$0")"

MSG="${1:-Update K-OS}"
STAMP="$(date +%Y%m%d-%H%M%S)"

# ASCEND + K-OS both play their sounds through aura.js; it's inlined into each
# generated page so a phone can never run a new page against a stale cached
# copy of the sound engine (or vice versa).
if [ -f "../MorningRitual/index.html" ]; then
  mkdir -p ascend
  python3 - <<'ASC'
src = open('../MorningRitual/index.html', encoding='utf-8').read()
tag = '<script src="../aura.js"></script>'
if src.count(tag) != 1:
    raise SystemExit('aura.js tag not found exactly once in ASCEND')
aura = open('aura.js', encoding='utf-8').read()
open('ascend/index.html', 'w', encoding='utf-8').write(src.replace(tag, '<script>\n' + aura + '</script>', 1))
ASC
fi

python3 - "$STAMP" <<'PY'
import sys
stamp = sys.argv[1]
src = open('App.html', encoding='utf-8').read()

anchor = '<meta name="theme-color" content="#0e1116">'
tags = (
'<meta name="apple-mobile-web-app-capable" content="yes">\n'
'<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n'
'<meta name="apple-mobile-web-app-title" content="K-OS">\n'
'<meta name="mobile-web-app-capable" content="yes">\n'
'<link rel="manifest" href="manifest.webmanifest">\n'
'<link rel="apple-touch-icon" href="apple-touch-icon.png">\n'
'<link rel="icon" type="image/png" href="icon-192.png">'
)
if src.count(anchor) != 1:
    raise SystemExit('theme-color anchor not found exactly once in App.html')
out = src.replace(anchor, anchor + '\n' + tags, 1)

tag = '<script src="aura.js"></script>'
if out.count(tag) != 1:
    raise SystemExit('aura.js tag not found exactly once in App.html')
out = out.replace(tag, '<script>\n' + open('aura.js', encoding='utf-8').read() + '</script>', 1)

marker = "const KOS_BUILD='DEV';"
if out.count(marker) != 1:
    raise SystemExit('KOS_BUILD marker not found exactly once in App.html')
out = out.replace(marker, "const KOS_BUILD='%s';" % stamp, 1)

open('web/index.html', 'w', encoding='utf-8').write(out)
open('web/version.txt', 'w', encoding='utf-8').write(stamp + '\n')
import subprocess
subprocess.run([sys.executable, 'classic.py', 'web/index.html', stamp], check=True)
print('generated build', stamp)
PY

git add -A classic/index.html classic/version.txt web/index.html web/version.txt ascend/index.html 2>/dev/null || true
git commit -q -m "$MSG

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" || { echo "nothing to commit"; exit 0; }
git push -q origin HEAD
echo "pushed — build $STAMP live shortly at https://elixara2.github.io/kyrylos/classic/"

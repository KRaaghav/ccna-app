#!/bin/sh
# Puts the web app online at GitHub Pages: npm run pages:publish
# The built site lives alone on the gh-pages branch. No other branch is touched.
set -eu
cd "$(dirname "$0")/.."
npm run pages:build
work=$(mktemp -d)
trap 'git worktree remove --force "$work/site" 2>/dev/null || true; rm -rf "$work"' EXIT
git fetch -q origin gh-pages
git worktree add -q --detach "$work/site" FETCH_HEAD
cd "$work/site"
git rm -rq .
cp -R "$OLDPWD/dist-pages/." .
rm -f _headers _redirects metadata.json
find . -name .DS_Store -delete
git add -A
if git diff --cached --quiet; then echo "Nothing changed, so nothing was published."; exit 0; fi
git commit -qm "Update the website"
git push -q origin HEAD:gh-pages
echo "Published. It shows up at the link within a few minutes."

#!/bin/sh
# Puts the web app online at https://kraaghav.github.io/uplink/: npm run pages:publish
# The finished site lives alone in the "uplink" repo, on its gh-pages branch.
set -eu
cd "$(dirname "$0")/.."
npm run pages:build
code=$(pwd)
name=$(git log -1 --format=%an)
email=$(git log -1 --format=%ae)
work=$(mktemp -d)
trap 'cd "$code"; rm -rf "$work"' EXIT
git init -q -b gh-pages "$work"
cd "$work"
git remote add origin https://github.com/KRaaghav/uplink.git
if git fetch -q origin gh-pages 2>/dev/null; then git reset -q --soft FETCH_HEAD; fi
cp -R "$code/dist-pages/." .
rm -f _headers _redirects metadata.json
find . -name .DS_Store -delete
git add -A
if git diff --cached --quiet; then echo "Nothing changed, so nothing was published."; exit 0; fi
git -c user.name="$name" -c user.email="$email" commit -qm "Update the website"
git -c http.postBuffer=20971520 push -q origin gh-pages
echo "Published. It shows up at the link within a few minutes."

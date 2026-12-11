#!/usr/bin/env bash
# Prints Markdown release notes for <tag>: the commits since the previous tag,
# grouped by their Conventional Commit type.
# Usage: tools/scripts/release-notes.sh <tag> [owner/repo]
set -euo pipefail

tag=$1
repo=${2:-${GITHUB_REPOSITORY:-}}
prev=$(git describe --tags --abbrev=0 "$tag^" 2>/dev/null || true)
log=$(git log --format=%s "${prev:+$prev..}$tag")
subjects=$(grep -vE '^chore: (bump version|release v)' <<<"$log" || true)

breaking='^[a-z]+(\([^)]*\))?!:'
feat='^feat(\([^)]*\))?:'
fix='^fix(\([^)]*\))?:'

# section <title> <grep args...>
section() {
  local title=$1 lines
  shift
  lines=$(grep -E "$@" <<<"$subjects" || true)
  [ -z "$lines" ] && return
  printf '### %s\n\n' "$title"
  sed -E -e 's/^[a-z]+\(([^)]+)\)!?: /- **\1:** /' -e 's/^[a-z]+!?: /- /' -e 's/^([^-])/- \1/' <<<"$lines"
  echo
}

section 'Breaking Changes' "$breaking"
section 'Features' "$feat"
section 'Bug Fixes' "$fix"
section 'Other Changes' -v -e "$breaking" -e "$feat" -e "$fix" -e '^$'

if [ -n "$prev" ] && [ -n "$repo" ]; then
  echo "**Full Changelog**: https://github.com/$repo/compare/$prev...$tag"
fi

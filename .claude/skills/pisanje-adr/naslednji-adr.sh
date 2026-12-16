#!/usr/bin/env bash
# Izpiše pot za naslednji ADR, npr. docs/adr/0011-napredek-ob-branju.md
# Uporaba: bash .claude/skills/pisanje-adr/naslednji-adr.sh "kratek opis"
set -euo pipefail
koren="$(git rev-parse --show-toplevel)"
zadnja=$(ls "$koren/docs/adr" | grep -oE '^[0-9]{4}' | sort -n | tail -1)
naslednja=$(printf '%04d' $((10#${zadnja:-0} + 1)))
opis=$(printf '%s' "${1:?Podaj kratek opis odločitve}" \
  | iconv -f utf-8 -t ascii//TRANSLIT \
  | tr '[:upper:]' '[:lower:]' \
  | sed -E 's/[^a-z0-9]+/-/g; s/^-+|-+$//g')
echo "docs/adr/${naslednja}-${opis}.md"

#!/usr/bin/env bash
# SAST avec Semgrep (conteneur officiel, sans télémétrie) : tests/security/semgrep.sh passe-2
set -uo pipefail
cd "$(dirname "$0")/../.."
name="${1:-dernier}"; export MSYS_NO_PATHCONV=1
root="$(pwd -W 2>/dev/null || pwd)"; out=reports/results/semgrep; mkdir -p "$out"
scan() { local label="$1"; shift; docker run --rm -v "$root:/src:ro" -v "$root/$out:/out" semgrep/semgrep \
  semgrep scan --metrics=off --json-output="/out/$name-$label.json" "$@" > "$out/$name-$label.txt" 2>&1; echo "$label : code $?"; }
scan backend  --config p/java --config p/owasp-top-ten --config p/security-audit --config p/jwt --config p/secrets /src/backend/src &
scan frontend --config p/react --config p/javascript --config p/owasp-top-ten --config p/secrets /src/frontend/src &
scan infra    --config p/dockerfile --config p/docker-compose --config p/nginx --config p/secrets /src/backend/Dockerfile /src/frontend/Dockerfile /src/frontend/nginx.conf.template /src/docker-compose.yml /src/docker-compose.dev.yml /src/scripts &
wait
grep -h "Ran " "$out/$name"-*.txt

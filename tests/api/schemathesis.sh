#!/usr/bin/env bash
# Tests générés depuis le contrat OpenAPI réel. Prérequis : pip install schemathesis==4.36.5
#   scripts/audit-env.sh up schemathesis 8482 && tests/api/schemathesis.sh http://127.0.0.1:8482 passe-1
# La déconnexion et le changement de mot de passe révoquent le jeton : ils sont testés sans jeton.
set -uo pipefail
cd "$(dirname "$0")/../.."
base="${1:-http://127.0.0.1:8482}"; name="${2:-dernier}"; out=reports/results/schemathesis; mkdir -p "$out"
st="${ST:-schemathesis}"; py="${PYTHON:-python}"
export PYTHONUTF8=1 NO_COLOR=1 MSYS_NO_PATHCONV=1
common=(--checks all --max-examples "${EXAMPLES:-40}" --generation-database none --seed 2026)
run() { # nom, options...
  local label="$1"; shift
  "$st" run "$base/v3/api-docs" "${common[@]}" "$@" > "$out/$name-$label.txt" 2>&1
  echo "$label : code $?"
}
user=$("$py" tests/security/jeton.py "$base" alice); admin=$("$py" tests/security/jeton.py "$base" admin)
# Sous Windows, le processus reste parfois ouvert après avoir écrit son bilan : on ferme alors le nôtre.
finish() {
  local pid="$1" file="$out/$name-$2.txt"
  while kill -0 "$pid" 2>/dev/null; do
    if grep -qE '^=+ .* in [0-9.]+s =+$' "$file" 2>/dev/null; then
      sleep 5
      for child in $(ps -e 2>/dev/null | awk -v p="$pid" '$2 == p {print $4}'); do
        command -v taskkill >/dev/null && taskkill //T //F //PID "$child" >/dev/null 2>&1
      done
      break
    fi
    sleep 2
  done
  echo "$2 : bilan écrit"
}
run anonyme & a=$!
run user  -H "Authorization: Bearer $user"  --exclude-path /api/auth/logout --exclude-path /api/users/me/password & u=$!
run admin -H "Authorization: Bearer $admin" --exclude-path /api/auth/logout --exclude-path /api/users/me/password & d=$!
finish $a anonyme; finish $u user; finish $d admin

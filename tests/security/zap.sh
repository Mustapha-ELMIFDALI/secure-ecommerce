#!/usr/bin/env bash
# DAST avec OWASP ZAP, sur les conteneurs locaux uniquement.
#   scripts/audit-env.sh up zap 8481 && tests/security/zap.sh http://127.0.0.1:8481 secure-ecommerce-audit-zap passe-1
set -uo pipefail
cd "$(dirname "$0")/../.."
base="${1:-http://127.0.0.1:8481}"; project="${2:-secure-ecommerce-audit-zap}"; name="${3:-dernier}"
out=reports/results/zap; mkdir -p "$out"
export MSYS_NO_PATHCONV=1
work="$(pwd -W 2>/dev/null || pwd)/$out"
token=$("${PYTHON:-python}" tests/security/jeton.py "$base" admin)
# Règles passives « beta » (dont 90004 : CORP, COEP). Par défaut, ZAP les télécharge à chaque lancement et, si le
# téléchargement échoue, continue sans le dire : le bilan paraît meilleur qu'il ne l'est.
# On les installe donc une seule fois dans une image locale, on vérifie leur présence, puis on analyse avec « -silent ».
image=secure-ecommerce-zap:local
if ! docker image inspect "$image" > /dev/null 2>&1; then
  for try in 1 2 3; do
    docker rm -f secure-ecommerce-zap-prep > /dev/null 2>&1
    docker run --name secure-ecommerce-zap-prep ghcr.io/zaproxy/zaproxy:stable \
      bash -c 'zap.sh -cmd -addonupdate -addoninstall pscanrulesBeta; ls /home/zap/.ZAP/plugin | grep -i "^pscanrulesBeta"' \
      && docker commit secure-ecommerce-zap-prep "$image" > /dev/null && break
    echo "Essai $try : règles « beta » non téléchargées" >&2
  done
  docker rm -f secure-ecommerce-zap-prep > /dev/null 2>&1
  docker image inspect "$image" > /dev/null 2>&1 || { echo "ÉCHEC : image ZAP non préparée, vérifier la connexion" >&2; exit 1; }
fi
zap() { local net="$1"; shift; docker run --rm --network "$net" -v "$work:/zap/wrk" "$image" "$@"; }
auth="-silent -config replacer.full_list(0).description=jwt -config replacer.full_list(0).enabled=true \
-config replacer.full_list(0).matchtype=REQ_HEADER -config replacer.full_list(0).matchstr=Authorization \
-config replacer.full_list(0).regex=false -config replacer.full_list(0).replacement=Bearer\ $token"
# ZAP appelle toutes les routes du contrat dès l'import. Sans ce filtre il se déconnecte lui-même,
# son jeton est révoqué et le reste de l'analyse ne voit que des réponses 401.
"${PYTHON:-python}" - "$base" "$out/openapi-zap.json" <<'PY'
import json, sys, urllib.request
api = json.load(urllib.request.urlopen(sys.argv[1] + "/v3/api-docs"))
for path in ("/api/auth/logout", "/api/users/me/password"):
    del api["paths"][path]
api["servers"] = [{"url": "http://backend:8080"}]
json.dump(api, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False)
PY
since=$(date -u +%Y-%m-%dT%H:%M:%SZ)
# 1. Passif sur le frontend   2. Actif sur l'API, à partir du contrat OpenAPI, avec un compte ADMIN fictif
zap secure-ecommerce_web zap-baseline.py -t http://frontend:8080 -z "-silent" -I -J "$name-frontend.json" -r "$name-frontend.html" > "$out/$name-frontend.txt" 2>&1 &
zap "${project}_web" zap-api-scan.py -t openapi-zap.json -f openapi -I -J "$name-api.json" -r "$name-api.html" -z "$auth" > "$out/$name-api.txt" 2>&1 &
wait
tail -n 3 "$out/$name-frontend.txt" "$out/$name-api.txt"
echo "Contrôle : événements vus par l'API pendant l'analyse"
docker logs --since "$since" "${project}-backend-1" 2>&1 | grep -oE "event=[A-Z_]+" | sort | uniq -c | tee "$out/$name-evenements.txt"
rm -f "$out/zap.yaml" "$out/openapi-zap.json"
for part in frontend api; do
  if ! grep -q '\[90004\]' "$out/$name-$part.txt"; then
    echo "ÉCHEC : analyse $part incomplète, règles « beta » absentes." >&2; exit 1
  fi
done
echo "Contrôle : règles « beta » présentes, analyses complètes"

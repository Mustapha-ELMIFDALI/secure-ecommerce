#!/usr/bin/env bash
# Instance jetable du code final pour un outil d'audit, sur la machine locale uniquement.
#   scripts/audit-env.sh up zap 8481     puis     scripts/audit-env.sh down zap
# Seuls les quotas par IP sont relevés (tous les outils partagent la même adresse) ;
# la limite de 5 essais de connexion par compte reste active.
# Pour tester la limite d'inscription elle-même : RATE_LIMIT_REGISTER_IP=20 scripts/audit-env.sh up limite 8485
set -euo pipefail
cd "$(dirname "$0")/.."
project="secure-ecommerce-audit-$2"
case "$1" in
  up)   API_PORT="$3" RATE_LIMIT_LOGIN_IP=100000 RATE_LIMIT_REGISTER_IP="${RATE_LIMIT_REGISTER_IP:-100000}" \
          docker compose -p "$project" up -d --build --wait backend ;;
  down) docker compose -p "$project" down -v ;;
esac

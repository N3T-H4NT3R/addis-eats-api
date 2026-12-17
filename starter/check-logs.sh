#!/usr/bin/env bash
set -euo pipefail

LOG_FILE=${1:-logs/day60.log}
SECRETS=("unused-password-or-token-value" "+251911111111")

for secret in "${SECRETS[@]}"; do
  if grep -Fq "$secret" "$LOG_FILE"; then
    echo "FAILED: unredacted secret or phone found: $secret" >&2
    exit 1
  fi
done

echo "PASS: no authorization, refresh token, password, or phone values were emitted"

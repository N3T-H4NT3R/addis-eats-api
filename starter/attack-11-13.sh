#!/usr/bin/env bash
set -euo pipefail
BASE_URL="${BASE_URL:-http://localhost:3000/api/v1}"
PASSWORD="Password123!"
login() { curl -sS "$BASE_URL/auth/login" -H 'Content-Type: application/json' --data "{\"email\":\"$1\",\"password\":\"$PASSWORD\"}" | node -e 'const r=JSON.parse(require("fs").readFileSync(0,"utf8")); process.stdout.write(r.accessToken||"")'; }
status() { curl -sS -o /dev/null -w '%{http_code}' "$@"; }
staff=$(login staff@addiseats.test)
admin=$(login admin@addiseats.test)

s=$(status -X PATCH "$BASE_URL/dishes/3" -H "Authorization: Bearer $staff" -H 'Content-Type: application/json' --data '{"name":"cross-tenant"}')
[[ "$s" == 403 ]] || { echo "Attack 11: expected 403, got $s" >&2; exit 1; }; echo 'PASS 11 restaurant staff cannot edit another restaurant dish (403)'

s=$(status -X PATCH "$BASE_URL/dishes/3" -H 'Content-Type: application/json' --data '{"name":"unauthenticated"}')
[[ "$s" == 401 ]] || { echo "Attack 12: expected 401, got $s" >&2; exit 1; }; echo 'PASS 12 unauthenticated dish update is rejected (401)'

s=$(status -X PATCH "$BASE_URL/dishes/3" -H "Authorization: Bearer $admin" -H 'Content-Type: application/json' --data '{"name":"admin update"}')
[[ "$s" == 200 ]] || { echo "Attack 13: expected 200, got $s" >&2; exit 1; }; echo 'PASS 13 admin can edit dish under normal policy (200)'

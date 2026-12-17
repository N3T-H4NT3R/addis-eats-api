#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:3000/api/v1}"
PASSWORD="Password123!"
calls=0

login() {
  curl --silent --show-error "$BASE_URL/auth/login" \
    -H 'Content-Type: application/json' \
    --data "{\"email\":\"$1\",\"password\":\"$PASSWORD\"}" \
    | node -e 'const r=JSON.parse(require("fs").readFileSync(0,"utf8")); process.stdout.write(r.accessToken || "")'
}

check() {
  local token="$1" method="$2" path="$3" expected="$4" label="$5" body="${6:-}"
  local args=(-sS -o /dev/null -w '%{http_code}' -X "$method" "$BASE_URL$path")
  [[ -n "$token" ]] && args+=(-H "Authorization: Bearer $token")
  if [[ -n "$body" ]]; then args+=(-H 'Content-Type: application/json' --data "$body"); fi
  local actual
  actual=$(curl "${args[@]}")
  calls=$((calls + 1))
  if [[ "$actual" != "$expected" ]]; then
    printf 'FAIL %-35s expected %s, got %s\n' "$label" "$expected" "$actual" >&2
    exit 1
  fi
  printf 'PASS %-35s %s\n' "$label" "$actual"
}

customer=$(login customer@addiseats.test)
staff=$(login staff@addiseats.test)
admin=$(login admin@addiseats.test)
courier=$(login courier@addiseats.test)

for actor in guest customer staff admin courier; do
  token=""
  [[ "$actor" != guest ]] && token=${!actor}
  check "$token" GET '/restaurants' 200 "$actor restaurants"
  check "$token" GET '/dishes' 200 "$actor dishes"
done

check "" PATCH '/dishes/1' 401 'guest dish 1' '{"name":"Updated"}'
check "$customer" PATCH '/dishes/1' 403 'customer dish 1' '{"name":"Updated"}'
check "$staff" PATCH '/dishes/1' 200 'staff dish 1' '{"name":"Updated"}'
check "$admin" PATCH '/dishes/1' 200 'admin dish 1' '{"name":"Updated"}'
check "$courier" PATCH '/dishes/1' 403 'courier dish 1' '{"name":"Updated"}'

check "" PATCH '/dishes/3' 401 'guest dish 2' '{"name":"Updated"}'
check "$customer" PATCH '/dishes/3' 403 'customer dish 2' '{"name":"Updated"}'
check "$staff" PATCH '/dishes/3' 403 'staff dish 2' '{"name":"Updated"}'
check "$admin" PATCH '/dishes/3' 200 'admin dish 2' '{"name":"Updated"}'
check "$courier" PATCH '/dishes/3' 403 'courier dish 2' '{"name":"Updated"}'

check "" GET '/orders/1' 401 'guest read order 1'
check "$customer" GET '/orders/1' 200 'customer read order 1'
check "$staff" GET '/orders/1' 200 'staff read order 1'
check "$admin" GET '/orders/1' 200 'admin read order 1'
check "$courier" GET '/orders/1' 200 'courier read order 1'

check "" GET '/orders/2' 401 'guest read order 2'
check "$customer" GET '/orders/2' 404 'customer read order 2'
check "$staff" GET '/orders/2' 200 'staff read order 2'
check "$admin" GET '/orders/2' 200 'admin read order 2'
check "$courier" GET '/orders/2' 200 'courier read order 2'

check "" PATCH '/orders/1/cancel' 401 'guest cancel order 1'
check "$customer" PATCH '/orders/1/cancel' 200 'customer cancel order 1'
check "$staff" PATCH '/orders/1/cancel' 200 'staff cancel order 1'
check "$admin" PATCH '/orders/1/cancel' 200 'admin cancel order 1'
check "$courier" PATCH '/orders/1/cancel' 403 'courier cancel order 1'

check "" PATCH '/orders/2/cancel' 401 'guest cancel order 2'
check "$customer" PATCH '/orders/2/cancel' 404 'customer cancel order 2'
check "$staff" PATCH '/orders/2/cancel' 200 'staff cancel order 2'
check "$admin" PATCH '/orders/2/cancel' 200 'admin cancel order 2'
check "$courier" PATCH '/orders/2/cancel' 403 'courier cancel order 2'

check "" PATCH '/orders/1/status' 401 'guest status order 1' '{"status":"CANCELLED"}'
check "$customer" PATCH '/orders/1/status' 403 'customer status order 1' '{"status":"CANCELLED"}'
check "$staff" PATCH '/orders/1/status' 200 'staff status order 1' '{"status":"CANCELLED"}'
check "$admin" PATCH '/orders/1/status' 200 'admin status order 1' '{"status":"CANCELLED"}'
check "$courier" PATCH '/orders/1/status' 200 'courier status order 1' '{"status":"CANCELLED"}'

[[ "$calls" -eq 45 ]] || { printf 'FAIL expected 45 calls, got %s\n' "$calls" >&2; exit 1; }
printf 'All %s authorization checks passed.\n' "$calls"

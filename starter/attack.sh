#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:3000/api/v1}"
CORS_ORIGIN_ALLOW="${CORS_ORIGIN_ALLOW:-http://localhost:5173}"
SCRIPT_DIR="$(cd -- "$(dirname -- "$0")" && pwd)"
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

pass() { printf 'PASS %s\n' "$1"; }
fail() { printf 'FAIL %s\n' "$1" >&2; exit 1; }
request() {
  local name="$1"; shift
  curl -sS -D "$TMP_DIR/$name.headers" -o "$TMP_DIR/$name.body" -w '%{http_code}' "$@"
}

# 1. Baseline response headers: Helmet, no Express fingerprint.
status="$(request headers "$BASE_URL/restaurants")"
[[ "$status" == 200 ]] || fail 'restaurant baseline did not return 200'
tr -d '\r' < "$TMP_DIR/headers.headers" | grep -qi '^strict-transport-security:' || fail 'HSTS missing'
tr -d '\r' < "$TMP_DIR/headers.headers" | grep -qi '^x-powered-by:' && fail 'X-Powered-By is present'
pass 'Helmet headers (HSTS present, X-Powered-By absent)'

# 2. A configured browser origin is allowed and credential support is explicit.
status="$(request cors-allowed -H "Origin: $CORS_ORIGIN_ALLOW" "$BASE_URL/restaurants")"
[[ "$status" == 200 ]] || fail 'allowed-origin request did not return 200'
tr -d '\r' < "$TMP_DIR/cors-allowed.headers" | grep -Fqi "access-control-allow-origin: $CORS_ORIGIN_ALLOW" || fail 'configured CORS origin not returned'
tr -d '\r' < "$TMP_DIR/cors-allowed.headers" | grep -qi '^access-control-allow-credentials: true' || fail 'CORS credentials header missing'
pass 'Configured CORS origin and credentials'

# 3. An unconfigured origin receives no Access-Control-Allow-Origin.
status="$(request cors-denied -H 'Origin: https://attacker.invalid' "$BASE_URL/restaurants")"
[[ "$status" == 200 ]] || fail 'CORS probe request did not return 200'
tr -d '\r' < "$TMP_DIR/cors-denied.headers" | grep -qi '^access-control-allow-origin:' && fail 'unconfigured origin was allowed'
pass 'Unconfigured CORS origin denied'

# 4. Registration cannot assign a privileged role.
status="$(request mass-assignment -X POST "$BASE_URL/auth/register" -H 'Content-Type: application/json' \
  --data-binary "@$SCRIPT_DIR/bad-bodies/mass-assignment.json")"
[[ "$status" == 400 ]] || fail "mass assignment expected 400, got $status"
pass 'Registration role mass assignment rejected (400)'

# 5. NoSQL-style object values do not pass string validation.
status="$(request nosql -X POST "$BASE_URL/auth/register" -H 'Content-Type: application/json' \
  --data-binary "@$SCRIPT_DIR/bad-bodies/nosql-shaped.json")"
[[ "$status" == 400 ]] || fail "NoSQL-shaped input expected 400, got $status"
pass 'NoSQL-shaped registration input rejected (400)'

# 6. With the two rejected attempts above, the sixth total registration attempt is throttled.
for attempt in 1 2 3 4; do
  status="$(request "register-throttle-$attempt" -X POST "$BASE_URL/auth/register" \
    -H 'Content-Type: application/json' \
    -d "{\"email\":\"throttle-$attempt@attack.test\",\"password\":\"SafePassword123!\"}")"
  if [[ "$attempt" -lt 4 && "$status" == 429 ]]; then
    fail 'registration throttled before its sixth request'
  fi
done
[[ "$status" == 429 ]] || fail "registration sixth request expected 429, got $status"
tr -d '\r' < "$TMP_DIR/register-throttle-4.headers" | grep -qi '^retry-after:' || fail 'registration Retry-After missing'
pass 'Registration throttle returns 429 and Retry-After'

# 7. Six wrong logins produce a shaped 429 carrying the caller's request id.
for attempt in 1 2 3 4 5 6; do
  request_id="day63-login-$attempt"
  status="$(request "login-$attempt" -X POST "$BASE_URL/auth/login" \
    -H 'Content-Type: application/json' -H "x-request-id: $request_id" \
    -d '{"email":"nobody@attack.test","password":"wrong-password"}')"
  if [[ "$attempt" -lt 6 && "$status" == 429 ]]; then fail 'login throttled before six requests'; fi
done
[[ "$status" == 429 ]] || fail "sixth wrong login expected 429, got $status"
tr -d '\r' < "$TMP_DIR/login-6.headers" | grep -qi '^retry-after:' || fail 'login Retry-After missing'
node - "$TMP_DIR/login-6.body" <<'NODE'
const fs = require('node:fs');
const body = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const keys = Object.keys(body).sort();
const expected = ['message', 'path', 'requestId', 'statusCode', 'timestamp'];
if (body.statusCode !== 429 || body.requestId !== 'day63-login-6' ||
    JSON.stringify(keys) !== JSON.stringify(expected) ||
    /(?:Error:|at\s+\S+\s+\()/i.test(JSON.stringify(body))) {
  throw new Error('429 response shape, request id, or stack check failed');
}
NODE
pass 'Six wrong logins return shaped 429, Retry-After, and request id'

# 8. Six invalid refreshes exercise the independent strict refresh limit.
for attempt in 1 2 3 4 5 6; do
  status="$(request "refresh-$attempt" -X POST "$BASE_URL/auth/refresh" \
    -H 'Content-Type: application/json' -d '{"refreshToken":"not-a-token"}')"
  if [[ "$attempt" -lt 6 && "$status" == 429 ]]; then fail 'refresh throttled before six requests'; fi
done
[[ "$status" == 429 ]] || fail "sixth refresh attempt expected 429, got $status"
tr -d '\r' < "$TMP_DIR/refresh-6.headers" | grep -qi '^retry-after:' || fail 'refresh Retry-After missing'
pass 'Refresh endpoint has a strict throttle and Retry-After'

# 9. A 100 KiB+ JSON body is rejected without exposing parser details.
node -e "require('node:fs').writeFileSync(process.argv[1], JSON.stringify({payload:'x'.repeat(110000)}))" \
  "$TMP_DIR/oversized.json"
status="$(
  curl -sS -D "$TMP_DIR/oversized.headers" -o "$TMP_DIR/oversized.body" -w '%{http_code}' \
    -X POST "$BASE_URL/auth/register" -H 'Content-Type: application/json' \
    --data-binary "@$TMP_DIR/oversized.json")"
[[ "$status" == 413 ]] || fail "oversized body expected 413, got $status"
node - "$TMP_DIR/oversized.body" <<'NODE'
const fs = require('node:fs');
const body = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
if (body.statusCode !== 413 || /(?:Error:|at\s+\S+\s+\()/i.test(JSON.stringify(body))) {
  throw new Error('oversized-body response is not a safe 413');
}
NODE
pass 'Oversized body rejected with stack-free 413'

# 10. Normal catalog reads and health checks remain available; unexpected errors stay stack-free.
for attempt in $(seq 1 400); do
  status="$(curl -sS -o /dev/null -w '%{http_code}' "$BASE_URL/restaurants")"
  [[ "$status" == 200 ]] || fail "restaurant read $attempt returned $status"
done
for attempt in $(seq 1 400); do
  status="$(curl -sS -o /dev/null -w '%{http_code}' "$BASE_URL/health")"
  [[ "$status" == 200 ]] || fail "health request $attempt returned $status"
done
status="$(request boom -H 'x-request-id: day63-boom' "$BASE_URL/_dev/boom")"
[[ "$status" == 500 ]] || fail "forced error expected 500, got $status"
node - "$TMP_DIR/boom.body" <<'NODE'
const fs = require('node:fs');
const body = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
if (body.statusCode !== 500 || body.message !== 'Internal server error' ||
    body.requestId !== 'day63-boom' || /(?:Error:|at\s+\S+\s+\()/i.test(JSON.stringify(body))) {
  throw new Error('internal error response leaked diagnostics or lost request id');
}
NODE
pass '400 restaurant reads and health checks succeed; unexpected 500 is stack-free'

printf 'All 10 Day 63 attack checks passed.\n'

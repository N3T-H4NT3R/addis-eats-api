#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:3000/api/v1}"
EMAIL="flow-${RANDOM}@addiseats.test"
PASSWORD='FlowPassword123!'

register=$(curl -fsS -X POST "$BASE_URL/auth/register" -H 'Content-Type: application/json' -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")
echo "register=$register"

login=$(curl -fsS -X POST "$BASE_URL/auth/login" -H 'Content-Type: application/json' -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")
printf '%s' "$login" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const v=JSON.parse(s);process.stdout.write(v.accessToken+'\n'+v.refreshToken)})" > /tmp/day61-tokens
access=$(sed -n '1p' /tmp/day61-tokens)
refresh=$(sed -n '2p' /tmp/day61-tokens)

curl -fsS "$BASE_URL/restaurants"

me=$(curl -fsS "$BASE_URL/auth/me" -H "Authorization: Bearer $access")
echo "me=$me"

expired_token=$(node -e "process.stdout.write(require('jsonwebtoken').sign({sub:1,type:'access'},'wrong-secret',{expiresIn:'-1s',algorithm:'HS256'}))" 2>/dev/null || true)
if [[ -n "$expired_token" ]]; then
  status=$(curl -sS -o /dev/null -w '%{http_code}' "$BASE_URL/auth/me" -H "Authorization: Bearer $expired_token")
  echo "expired_status=$status"
fi

refresh_result=$(curl -fsS -X POST "$BASE_URL/auth/refresh" -H 'Content-Type: application/json' -d "{\"refreshToken\":\"$refresh\"}")
printf '%s' "$refresh_result" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const v=JSON.parse(s);process.stdout.write(v.accessToken+'\n'+v.refreshToken)})" > /tmp/day61-tokens-next
new_access=$(sed -n '1p' /tmp/day61-tokens-next)
new_refresh=$(sed -n '2p' /tmp/day61-tokens-next)

curl -fsS "$BASE_URL/auth/me" -H "Authorization: Bearer $new_access"
old_refresh_status=$(curl -sS -o /dev/null -w '%{http_code}' -X POST "$BASE_URL/auth/refresh" -H 'Content-Type: application/json' -d "{\"refreshToken\":\"$refresh\"}")
echo "rotated_old_refresh_status=$old_refresh_status"
rm -f /tmp/day61-tokens /tmp/day61-tokens-next

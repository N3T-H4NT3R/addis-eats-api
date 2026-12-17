#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "$0")" && pwd)"
BASE_URL="${BASE_URL:-http://localhost:3000/api/v1}"
RESPONSE_FILE="$(mktemp)"
trap 'rm -f "$RESPONSE_FILE"' EXIT

check_response() {
  local status="$1"
  local expected="$2"
  local request_id="$3"
  local file_name="$4"

  node - "$RESPONSE_FILE" "$status" "$expected" "$request_id" "$file_name" <<'NODE'
const fs = require('node:fs');
const [file, status, expected, requestId, fileName] = process.argv.slice(2);
const body = JSON.parse(fs.readFileSync(file, 'utf8'));
const keys = Object.keys(body).sort();
const required = ['message', 'path', 'requestId', 'statusCode', 'timestamp'];
const message = Array.isArray(body.message) ? body.message.join('; ') : body.message;
const stackLike = /(?:Error:|at\s+\S+\s+\()/i.test(JSON.stringify(body));

process.stdout.write(`${status} ${message}\n`);
if (status !== expected) {
  console.error(`${fileName}: expected ${expected}, received ${status}`);
  process.exitCode = 1;
}
if (body.statusCode !== Number(status) || JSON.stringify(keys) !== JSON.stringify(required)) {
  console.error(`${fileName}: response does not have the standard five-field shape`);
  process.exitCode = 1;
}
if (body.requestId !== requestId || typeof body.path !== 'string' || typeof body.timestamp !== 'string') {
  console.error(`${fileName}: path, timestamp, or requestId is invalid`);
  process.exitCode = 1;
}
if (stackLike) {
  console.error(`${fileName}: response contains a stack trace`);
  process.exitCode = 1;
}
if (fileName === '06-invalid-nested-dish-id.json' && !String(message).includes('lines.0.dishId')) {
  console.error(`${fileName}: nested validation did not name lines.0.dishId`);
  process.exitCode = 1;
}
if (fileName === '_dev/boom' && (status !== '500' || message !== 'Internal server error')) {
  console.error('Forced TypeError did not return a generic 500');
  process.exitCode = 1;
}
NODE
}

count=0
for body_file in "$SCRIPT_DIR"/bad-requests/*.json; do
  file_name="$(basename "$body_file")"
  expected="$(awk -v name="$file_name" '$1 == name { print $2 }' "$SCRIPT_DIR/expected.md")"
  if [[ -z "$expected" ]]; then
    printf 'Missing expected status for %s\n' "$file_name" >&2
    exit 1
  fi

  request_id="day58-${file_name%.json}"
  status="$(curl -sS -o "$RESPONSE_FILE" -w '%{http_code}' \
    -H 'content-type: application/json' \
    -H "x-request-id: $request_id" \
    --data-binary "@$body_file" \
    "$BASE_URL/orders")"
  check_response "$status" "$expected" "$request_id" "$file_name"
  count=$((count + 1))
done

if [[ "$count" -ne 12 ]]; then
  printf 'Expected 12 bad-request bodies, found %s\n' "$count" >&2
  exit 1
fi

request_id='day58-forced-type-error'
status="$(curl -sS -o "$RESPONSE_FILE" -w '%{http_code}' \
  -H "x-request-id: $request_id" \
  "$BASE_URL/_dev/boom")"
check_response "$status" 500 "$request_id" '_dev/boom'

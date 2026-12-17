#!/bin/sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$ROOT"

count() {
  pattern=$1
  shift
  matches=$(grep -R -E -o "$pattern" "$@" 2>/dev/null || true)
  if [ -n "$matches" ]; then
    printf '%s\n' "$matches" | wc -l | tr -d ' '
  else
    printf '0\n'
  fi
}

CONSOLE_PATTERN='console'
CONSOLE_PATTERN="${CONSOLE_PATTERN}\\.log"
FORWARD_REF_PATTERN='forward'
FORWARD_REF_PATTERN="${FORWARD_REF_PATTERN}Ref"
API_KEY_GUARD_PATTERN='ApiKey'
API_KEY_GUARD_PATTERN="${API_KEY_GUARD_PATTERN}Guard"

printf '%-42s %s\n' 'Check' 'Count'
printf '%-42s %s\n' '------------------------------------------' '-----'
printf '%-42s %s\n' 'process.env outside central config' "$(count 'process\.env' src test --exclude=app.config.ts)"
printf '%-42s %s\n' 'Circular-reference helper occurrences' "$(count "$FORWARD_REF_PATTERN" src test)"
printf '%-42s %s\n' 'API-key guard identifier occurrences' "$(count "$API_KEY_GUARD_PATTERN" src test)"
printf '%-42s %s\n' 'Direct console calls in code and helpers' "$(count "$CONSOLE_PATTERN" src test starter)"
printf '%-42s %s\n' 'Environment variables documented' "$(count '^[A-Z][A-Z0-9_]*=' .env.example)"
printf '%-42s %s\n' 'Validated config fields' "$(count 'environment\.[A-Z_]+' src/config/app.config.ts)"
printf '%-42s %s\n' 'Global guard registrations' "$(count 'provide: APP_GUARD' src/app.module.ts)"
printf '%-42s %s\n' 'Global interceptor registrations' "$(count 'provide: APP_INTERCEPTOR' src/app.module.ts)"
printf '%-42s %s\n' 'Global exception filters' "$(count 'provide: APP_FILTER' src/app.module.ts)"
printf '%-42s %s\n' 'Seeded users' "$(count 'email:' src/users/users.seed.ts)"
printf '%-42s %s\n' 'Seeded orders' "$(count 'status:' src/orders/orders.seed.ts)"
printf '%-42s %s\n' 'Direct console calls in application source' "$(count "$CONSOLE_PATTERN" src)"
printf '\nCheckpoint 2 — source audit (after counts)\n'
printf '%-42s %s\n' 'process.env outside central config' "$(count 'process\.env' src --exclude=app.config.ts)"
printf '%-42s %s\n' 'Direct console calls in src/' "$(count "$CONSOLE_PATTERN" src)"
printf '%-42s %s\n' 'TODO / FIXME in source and tests' "$(count 'TODO|FIXME' src test)"
printf '%-42s %s\n' 'API-key guard identifier in source' "$(count "$API_KEY_GUARD_PATTERN" src)"
printf '%-42s %s\n' 'Circular-reference helper in source' "$(count "$FORWARD_REF_PATTERN" src)"
printf '%-42s %s\n' 'ETB formatter implementations' "$(count 'Intl\.NumberFormat' src)"
printf '%-42s %s\n' 'Shared API error envelope builders' "$(count 'function createApiError' src/common/api-error.ts)"
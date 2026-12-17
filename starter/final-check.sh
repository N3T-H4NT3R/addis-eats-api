#!/usr/bin/env sh
set -eu

cd "$(dirname "$0")/.."

npm run build
npm run lint
npm test -- --runInBand
npm run test:e2e -- --runInBand

test -f openapi.json
test -f postman/addis-eats.openapi.collection.json
test -f demo.md

python3 - <<'PY'
import json
from pathlib import Path

design = Path('DESIGN.md').read_text()
section = design.split('## 7. Divergences found today', 1)[1]
if '| Date | Divergence |' in section:
    raise SystemExit('Section 7 has not been emptied')

with open('openapi.json') as f:
    document = json.load(f)
for path, item in document.get('paths', {}).items():
    for method, operation in item.items():
        if method not in {'get', 'post', 'put', 'patch', 'delete', 'options', 'head'}:
            continue
        if not operation.get('tags'):
            raise SystemExit(f'untagged operation: {method.upper()} {path}')
        responses = operation.get('responses', {})
        if not any(str(status).startswith(('4', '5')) for status in responses):
            raise SystemExit(f'no failure response: {method.upper()} {path}')
print('final-check: OpenAPI structure passed')
PY

#!/bin/sh
# Teste local Etapa 4: npm install wrangler@4 && sh rodar.sh
node teste-avaliador.mjs || exit 1
node teste-admin.mjs || exit 1
rm -rf .wrangler
echo 'ADMIN_TOKEN=teste' > .dev.vars
npx wrangler d1 execute tutor --local --file=schema.sql >/dev/null 2>&1
npx wrangler dev --local --port 8787 > dev.log 2>&1 &
PID=$!
for i in $(seq 1 60); do curl -s -o /dev/null http://127.0.0.1:8787 && break; sleep 1; done
node teste.mjs
STATUS=$?
kill $PID
rm -f .dev.vars
exit $STATUS

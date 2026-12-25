#!/bin/sh
set -e
# Teste local limpo: não cria, altera nem apaga .dev.vars ou .wrangler existentes.
if [ ! -d node_modules ]; then
  npm ci || npm install
fi
node teste-avaliador.mjs
node teste-admin.mjs
node scripts/rodar-e2e.mjs

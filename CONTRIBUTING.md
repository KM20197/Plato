# Contribuindo com o Platão

Obrigado por considerar contribuir com o **Platão — Tutor Socrático de Decisões em Administração**!

## Requisitos
- Node.js 22+
- Wrangler v4 (`npm install wrangler@4`) apenas para testes E2E locais e deploy.

## Como executar os testes locais
```bash
# Testes unitários (rubrica, resiliência IA e utilitários admin)
npm test

# Verificação de sintaxe dos scripts embutidos nos HTMLs
node -e "Promise.all([import('./src/app-html.js'), import('./src/admin-html.js')]).then(([{APP_HTML},{ADMIN_HTML}]) => { new Function(APP_HTML.match(/<script>([\s\S]*)<\/script>/)[1]); new Function(ADMIN_HTML.match(/<script>([\s\S]*)<\/script>/)[1]); console.log('OK'); })"

# Suíte ponta a ponta (Worker + D1 local)
npm run test:e2e
```

## Regras de segurança e privacidade
- **Nunca** faça commit de `wrangler.toml`, `.dev.vars`, tokens (`ADMIN_TOKEN`, `SESSION_SECRET`, `GEMINI_API_KEY`) ou arquivos CSV com dados reais de estudantes.
- Use `wrangler.example.toml` ao documentar novas variáveis de ambiente.
- Qualquer mudança no avaliador (`src/avaliador.js`) deve manter a garantia de que `codigo_hash`, `nome_aluno`, `email_aluno` e `turma` **nunca** sejam enviados aos modelos de IA.

## Fluxo de contribuição
1. Crie uma branch descritiva a partir de `main`.
2. Faça alterações pequenas, claras e acompanhadas de testes.
3. Confirme que `npm test` passa sem falhas.
4. Abra um Pull Request descrevendo o problema resolvido e o comportamento esperado.

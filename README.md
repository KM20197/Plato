# Platão — Tutor Socrático de Decisões em Administração

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25611511.svg)](https://doi.org/10.5281/zenodo.25611511)

Aplicação web responsiva (PWA leve) para o ensino superior de Administração de Empresas, executada sem custo mensal no plano gratuito de **Cloudflare Workers + D1 + Workers AI**.

## Principais recursos
- **Módulos configuráveis:** 5 questões por módulo (compatível com 8 módulos ou quantos forem publicados via Planilha Google), com **2 a 4 alternativas** (`A` a `D`) por questão e embaralhamento determinístico por estudante.
- **Confronto socrático obrigatório:** após a escolha inicial e a justificativa (200 a 1.000 caracteres), o tutor desafia o argumento do estudante (mesmo quando acerta) antes da réplica (3 a 800 caracteres) e da escolha final.
- **Avaliação híbrida 40/60 (escala 0 a 100):** 40 pontos determinísticos pela escolha final + 60 pontos por rubrica analítica em 4 critérios (`conceitos`, `dados`, `comparacao`, `confronto`), com disparo imediato via `ctx.waitUntil` e fila assíncrona via Cron (`*/10 * * * *`) como rede de segurança.
- **Feedback formativo imediato sem vazar gabarito:** exibe nota e feedback formativo (2 a 4 frases) ao concluir o módulo, liberando o gabarito comentado somente após `fecha_em`.
- **Painel do Docente (`/admin`):** indicadores de trajetória decisória (acerto direto, aprendizagem mediada e recuo sob pressão), tabela agrupada de exceções e contestações com validação em lote e reprocessamento via IA, cadastro de turmas com Nome/E-mail/Código e exportação única pronta para **Google Classroom** (escala 0–100 ou 0–10), além de amostra de calibração às cegas.
- **Privacidade e LGPD:** códigos de acesso armazenados com hash SHA-256; nome e e-mail (Opção B) ficam protegidos pelo Cloudflare Access em `/admin` e `/api/admin/*`, e **nenhum identificador pessoal é enviado aos modelos de IA**.

## Estrutura do repositório
```text
├── schema.sql                    # Esquema do banco Cloudflare D1 (SQLite)
├── migracao-v2-para-etapa3.sql   # Migração incremental de versões anteriores
├── migracao-etapa5.sql           # Migração (feedback_formativo + nome/e-mail em codigos)
├── wrangler.example.toml         # Modelo de configuração do Worker (copie para wrangler.toml)
├── scripts/
│   └── calcular-kappa.mjs        # Cálculo do Kappa ponderado quadrático de Cohen (Etapa 5)
├── sheets/
│   └── Publicar.gs               # Script do Google Sheets para autoria e publicação de módulos
├── src/
│   ├── worker.js                 # Roteamento, API do estudante, API docente e Cron
│   ├── confronto.js              # Geração do confronto socrático (Workers AI + reserva)
│   ├── avaliador.js              # Fila assíncrona, rubrica 40/60 e regras de exceção
│   ├── admin.js                  # Indicadores, exceções, códigos, CSV e exclusão segura
│   ├── app-html.js               # Interface PWA do estudante (/)
│   └── admin-html.js             # Painel do Docente (/admin)
├── teste-avaliador.mjs           # Testes unitários da rubrica e validações
├── teste-admin.mjs               # Testes unitários de CSV e limites de turma
├── teste.mjs                     # Teste ponta a ponta (E2E) com 2, 3 e 4 alternativas
├── rodar.sh                      # Script de execução completa dos testes locais
├── LICENSE                       # Licença MIT
├── CITATION.cff                  # Metadados de citação acadêmica
└── .zenodo.json                  # Metadados para arquivamento automático no Zenodo
```

## Instalação e publicação na Cloudflare
1. Copie `wrangler.example.toml` para `wrangler.toml` e preencha seu `account_id` e `database_id` do D1.
2. Instale o Wrangler v4:
   ```bash
   npm install wrangler@4
   ```
   Se o `npm` bloquear os scripts de pós-instalação de `esbuild` e `workerd` (aviso `allowScripts` / `npm warn install-scripts`), aprove-os e conclua a instalação:
   ```bash
   npm install-scripts ls
   npm install-scripts approve esbuild workerd
   npm rebuild esbuild workerd
   ```
3. Aplique o esquema no banco D1 (caso ainda não exista; se o banco for da Etapa 1 v2 / Etapa 2 e ainda não tiver `tentativas_ia`, execute `migracao-v2-para-etapa3.sql`):
   ```bash
   npx wrangler d1 execute tutor --remote --file=schema.sql
   ```
4. Configure os segredos no Worker (se ainda não configurados):
   ```bash
   npx wrangler secret put ADMIN_TOKEN
   npx wrangler secret put SESSION_SECRET
   ```
5. Execute os testes locais:
   ```bash
   sh rodar.sh
   ```
   *(No Windows/PowerShell, rode `node teste-avaliador.mjs`, `node teste-admin.mjs`, crie `.dev.vars` com `ADMIN_TOKEN=teste`, aplique `schema.sql` no D1 local, suba `npx wrangler dev --local --port 8787`, rode `node teste.mjs` e apague `.dev.vars` ao final.)*
6. Publique na Cloudflare:
   ```bash
   npx wrangler deploy
   ```
7. Atualize o código de `sheets/Publicar.gs` no **Apps Script** da sua Planilha Google para suportar 2 a 4 alternativas por questão.

## Acesso
- **Estudantes:** `https://<seu-worker>.workers.dev/`
- **Painel do Docente:** `https://<seu-worker>.workers.dev/admin` (autenticação por `ADMIN_TOKEN` ou Cloudflare Access)

## Etapa 5 — Calibração científica (Kappa de Cohen)
Exporte a amostra de calibração às cegas (30 respostas, sem identificação do estudante) pelo Painel do Docente em **Notas, Drive e Classroom → Amostra de calibração às cegas**, preencha as colunas `doc_conceitos`, `doc_dados`, `doc_comparacao` e `doc_confronto` e execute (Node puro, sem dependências externas):
```bash
node scripts/calcular-kappa.mjs caminho/para/platao-calibracao.csv
```
O script calcula o **kappa ponderado quadrático de Cohen** por critério e global, exibindo o parecer automático (**Aprovado** se `κ >= 0.70`, ou **Requer ajuste de prompt/modelo**).

## Avisos de terceiros, licença e citação
Consulte [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) para detalhes de licenças de dependências e compatibilidade com MIT. Distribuído sob a [Licença MIT](LICENSE). Consulte [`CITATION.cff`](CITATION.cff) para citação acadêmica — DOI: [`10.5281/zenodo.25611511`](https://doi.org/10.5281/zenodo.25611511).

# Platão — Tutor Socrático de Decisões em Administração

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25611510.svg)](https://doi.org/10.5281/zenodo.25611510)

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
├── migrations/                   # Fonte única do schema do banco D1 (0001 a 0005)
│   ├── 0001_baseline.sql         # Esquema completo baseline (CREATE IF NOT EXISTS)
│   ├── 0002_prompt_a.sql         # Segurança: hash_acesso, id_publico, login_falhas, calibração por lote
│   ├── 0003_prompt_b.sql         # resposta_docente, modo_economico, usage, locking IA e log_admin
│   ├── 0004_prompt_c.sql         # Tabela configuracoes (fim_semestre editável no /admin)
│   └── 0005_v111.sql             # Normalização segura de datas para ISO UTC
├── legacy/                       # Migrações históricas (não aplicar sobre migrations/)
│   ├── README.md                 # Aviso de que causam duplicate column name
│   ├── migracao-v2-para-etapa3.sql
│   └── migracao-etapa5.sql
├── tests/
│   ├── schema-equivalencia.mjs   # Valida migrations/ contra o snapshot e ausência de schema.sql
│   └── fixtures/
│       └── schema-esperado.json  # Snapshot versionado do schema (0001 a 0005)
├── wrangler.example.toml         # Modelo de configuração do Worker (copie para wrangler.toml)
├── scripts/
│   ├── rodar-e2e.mjs             # Execução E2E segura em diretório temporário (preserva .dev.vars)
│   └── calcular-kappa.mjs        # Cálculo do Kappa ponderado quadrático de Cohen (Etapa 5)
├── sheets/
│   └── Publicar.gs               # Script do Google Sheets para autoria e publicação de módulos
├── src/
│   ├── worker.js                 # Roteamento, APIs, CSP com nonce, cabeçalhos e Cron
│   ├── confronto.js              # Geração do confronto socrático (Workers AI + reserva)
│   ├── avaliador.js              # Fila assíncrona, rubrica 40/60, locking paralelo e regras de exceção
│   ├── admin.js                  # Indicadores, exceções, códigos, CSV, LGPD e média agregada
│   ├── app-html.js               # Interface PWA do estudante (/)
│   ├── admin-html.js             # Painel do Docente (/admin)
│   └── icons.js                  # Ícones PWA PNG 192×192 e 512×512
├── teste-avaliador.mjs           # Testes unitários da rubrica, parser JSON e anti-vazamento
├── teste-admin.mjs               # Testes unitários de CSV, LGPD e média agregada (<= 2 queries)
├── teste.mjs                     # Teste ponta a ponta (E2E) com 2, 3 e 4 alternativas
├── rodar.sh                      # Script de execução completa dos testes locais
├── LICENSE                       # Licença MIT (Ricardo Coutinho Mello)
├── CITATION.cff                  # Metadados de citação acadêmica (v1.1.1)
├── CHANGELOG.md                  # Histórico de versões
└── .zenodo.json                  # Metadados para arquivamento automático no Zenodo (v1.1.1)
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
3. Aplique as migrações D1 em ordem (`0001` a `0005`) usando exclusivamente o Wrangler:
   - **Local:**
     ```bash
     npx wrangler d1 migrations apply tutor --local
     ```
   - **Remoto (produção — exige backup prévio do D1 e autorização do responsável):**
     ```bash
     npx wrangler d1 migrations apply tutor --remote
     ```
4. Configure os segredos obrigatórios no Worker (sem fallback para `ADMIN_TOKEN`):
   ```bash
   npx wrangler secret put ADMIN_TOKEN
   npx wrangler secret put SESSION_SECRET
   ```
   Opcionalmente (recomendado para conformidade LGPD, art. 9º):
   ```bash
   npx wrangler secret put CONTROLADOR_LGPD
   npx wrangler secret put CONTATO_LGPD
   npx wrangler secret put BASE_LEGAL_LGPD
   ```
   *(A data `FIM_SEMESTRE` pode ser definida e atualizada diretamente no `/admin`, pelo badge **LGPD**, com fallback para `env.FIM_SEMESTRE`. O fallback Gemini só é ativado quando `GEMINI_PLANO_PAGO=true`.)*
5. Proteja no **Cloudflare Zero Trust → Access** apenas os caminhos `/admin` e `/api/admin/*` (nunca proteja `/`, `/api/privacidade`, `/api/entrar`, `/api/modulos*`, `/api/tentativas*` nem `/api/avaliacoes*`).
6. Execute os testes locais em ambiente isolado (preserva `.dev.vars` e `.wrangler` existentes):
   ```bash
   npm test
   npm run test:e2e
   ```
7. Publique na Cloudflare:
   ```bash
   npx wrangler deploy
   ```
8. Atualize o código de `sheets/Publicar.gs` no **Apps Script** da sua Planilha Google para suportar 2 a 4 alternativas por questão e confirmação de avisos de letras.

## Acesso e privacidade
- **Estudantes:** `https://<seu-worker>.workers.dev/` — códigos gerados exclusivamente no navegador e armazenados apenas como hash SHA-256 (`hash_acesso`). Réplica socrática com mínimo de **3** e máximo de **800** caracteres. Notas, rubrica, feedback e gabarito são liberados somente após `fecha_em`.
- **Painel do Docente:** `https://<seu-worker>.workers.dev/admin` (protegido por Cloudflare Access / `ADMIN_TOKEN` + CSRF).

## Etapa 5 — Calibração científica (Kappa de Cohen)
No `/admin`, gere um lote de calibração cega (`lote_id`), baixe `calibracao_docente_cega.csv` e `calibracao_ia_chave.csv`, preencha as colunas `doc_conceitos`, `doc_dados`, `doc_comparacao` e `doc_confronto` às cegas e execute (Node puro, sem dependências externas):
```bash
node scripts/calcular-kappa.mjs calibracao_docente_cega.csv calibracao_ia_chave.csv
```
O script valida o pareamento por `lote_id` e `id_amostra`, aborta se houver coluna `ia_` no arquivo docente e calcula o **kappa ponderado quadrático de Cohen** por critério e global (**Aprovado** se `κ >= 0.70`).

## Avisos de terceiros, licença e citação
Consulte [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) para detalhes de licenças de dependências e compatibilidade com MIT. Distribuído sob a [Licença MIT](LICENSE). Consulte [`CITATION.cff`](CITATION.cff) para citação acadêmica — DOI conceitual: [`10.5281/zenodo.25611510`](https://doi.org/10.5281/zenodo.25611510) (versão `1.1.1`: [`10.5281/zenodo.25762785`](https://zenodo.org/records/25762785); versão `1.1.0`: [`10.5281/zenodo.25632799`](https://doi.org/10.5281/zenodo.25632799); versão `1.0.0`: `10.5281/zenodo.25611511`).

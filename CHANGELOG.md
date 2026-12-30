# Changelog

Todas as mudanças relevantes deste projeto são documentadas neste arquivo.
O formato segue [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o versionamento segue [Semantic Versioning](https://semver.org/).

## [Não lançado]
### Alterado
- Limpeza estrutural do schema: removido `schema.sql` duplicado da raiz (`migrations/` é a única fonte de verdade do banco D1).
- Migrações antigas (`migracao-v2-para-etapa3.sql` e `migracao-etapa5.sql`) movidas para `legacy/` com aviso em `legacy/README.md`.
- Adicionado teste de equivalência `tests/schema-equivalencia.mjs` com snapshot `tests/fixtures/schema-esperado.json` no `npm test`.
- `README.md` atualizado com procedimento único de banco via Wrangler (`--local` e `--remote` com backup prévio/autorização) e árvore de arquivos atualizada.

## [1.1.1] — 2026-12-29
DOI Zenodo da versão `1.1.1`: [`10.5281/zenodo.25762785`](https://zenodo.org/records/25762785) (DOI conceitual: [`10.5281/zenodo.25611510`](https://doi.org/10.5281/zenodo.25611510)).

### Adicionado
- Controles completos de calibração cega no `/admin` (seleção de módulo, **Gerar nova amostra**, **Baixar novamente**, download separado de CSV docente cego e chave da IA) com `conceitos_chave` e `justificativa_esperada`.
- Interface no `/admin` para **Regenerar código** (por aluno e por turma, gerando no navegador e exibindo uma única vez + CSV) e **Editar textos** do módulo com confirmação de avisos de letras.
- Migração `migrations/0005_v111.sql` para normalização segura de datas (`strftime` preservando valores não interpretáveis).

### Alterado
- Regra única de nota e média (`calcularStatusENotaModulo`, `calcularMediaConsolidada`, `carregarMatrizNotas`) com no máximo 4 consultas SQL na matriz e no JSON.
- `liberacao_em = fecha_em + 60 s` aplicada a notas, gabarito, contestação e média; `/resultado` passa a responder `200` após liberação mesmo para quem não concluiu (0 sobre o total do módulo).
- `codigo_hash` substituído por `id_publico` em todos os CSVs e JSON; `hash_sha256` removido do CSV de distribuição.
- Publicação exige fuso explícito (`Z` ou `±HH:MM`) e grava `abre_em`/`fecha_em` em ISO UTC.
- Aviso LGPD explicita leitura por IA, publicação automática sem alerta e contestação; `/api/privacidade` e avaliador compartilham `geminiPermitido(env)`.
- Confronto passa à reserva no menor valor entre `LIMITE_CONFRONTO_NEURONS` e 85% de `LIMITE_TOTAL_NEURONS`.

### Corrigido
- Exceções de cota/serviço da IA (`erro_servico`) não incrementam `tentativas_ia`, liberam o lock, registram o último erro e interrompem o lote.
- Módulo arquivado bloqueia iniciar, escolha inicial e réplica (mantendo resultados visíveis).
- Contestação conta como aberta quando `validado_em` é nulo ou anterior a `contestado_em`.
- Regeneração por turma rejeita o lote inteiro se qualquer `id_publico` não pertencer à turma.

### Removido
- Rota/opção legada `formato=calibracao` e modo de arquivo único de `scripts/calcular-kappa.mjs`.

## [1.1.0] — 2026-12-25
DOI Zenodo da versão `1.1.0`: [`10.5281/zenodo.25632799`](https://doi.org/10.5281/zenodo.25632799) (DOI conceitual: [`10.5281/zenodo.25611510`](https://doi.org/10.5281/zenodo.25611510)).

### Adicionado
- Migrações versionadas em `migrations/` (`0001_baseline.sql` a `0004_prompt_c.sql`) via `wrangler d1 migrations`.
- Separação de `hash` (imutável) e `hash_acesso` (regenerável) em `codigos`, com códigos gerados exclusivamente no navegador e `id_publico` (`EST-...`) em telas e CSVs.
- Proteção CSRF (`Origin` + `Content-Type: application/json`), rate limit por HMAC de IP no login (`429` após 100 falhas/15 min), reserva atômica anti-corrida com lease de 2 min e `SESSION_SECRET` estrito (sem fallback para `ADMIN_TOKEN`).
- Calibração científica cega por `lote_id` (`calibracao_docente_cega.csv` e `calibracao_ia_chave.csv`) com validação pareada no `scripts/calcular-kappa.mjs`.
- Coluna `resposta_docente` obrigatória ao resolver contestação, paginação por aluno no `/admin` (`page`, `pageSize=50`), Modo Econômico de confronto por módulo, uso real de tokens/neurons (`@cf/google/gemma-4-26b-a4b-it`), locking paralelo `status_ia`/`ia_lock_em` (5 min) e auditoria `log_admin`.
- Conformidade LGPD (art. 9º): endpoint `GET /api/privacidade`, aviso curto com modal acessível na tela do estudante, badge compacto no cabeçalho do `/admin`, `FIM_SEMESTRE` editável em `configuracoes` (com fallback para `env.FIM_SEMESTRE`) e exclusão/edição individual de aluno em transação única.
- Ícones PWA PNG `192×192` e `512×512`, CSP com `nonce` por requisição (`script-src 'nonce-...'`, sem `'unsafe-inline'` para scripts), `frame-ancestors 'none'`, `base-uri 'none'`, `form-action 'self'` e cabeçalhos `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy` e `Permissions-Policy`.
- Cálculo agregado da média geral em no máximo 2 consultas SQL (`calcularMediasGerais`).
- Feedback formativo imediato (`feedback_formativo`) disparado via `ctx.waitUntil(...)` ao concluir a Etapa 2, sem revelar nota, rubrica, feedback ou gabarito antes de `fecha_em`.
- Tema claro verde na interface do estudante (`#eaf4ee`, `#ffffff`, `#cfe3d7`, `#162b22`, `#1f6f54`).
- Botões **Validar exceções técnicas (N)** e **Reprocessar pendentes com IA (N)**, e tabela agrupada por estudante em **Exceções e Contestações**.
- `THIRD_PARTY_NOTICES.md`, `CHANGELOG.md`, `CONTRIBUTING.md` e workflow de CI no GitHub Actions com E2E em clone limpo.

### Alterado
- Mínimo da réplica alterado de 80 para 3 caracteres no frontend, na API e no prompt do avaliador.
- `GEMINI_PLANO_PAGO=true` exigido para habilitar fallback Gemini (padrão desativado).
- `fecha_em` obrigatório na publicação e bloqueado para alteração após o vencimento.
- `CITATION.cff`, `.zenodo.json` e `LICENSE` atualizados com nome completo (`Ricardo Coutinho Mello`) e versão `1.1.0`.

### Corrigido
- Bloqueio total de notas, rubrica, trajetória, feedback e gabarito antes de `fecha_em`.
- Resposta `500` em JSON genérico sem detalhes internos em erros inesperados no Worker.
- Removidos atributos HTML5 nativos (`minlength`/`required`) em `src/app-html.js` para eliminar tooltips em inglês no Chrome/Edge.

## [1.0.0] — 2026-12-24
### Adicionado
- Versão inicial completa (Etapas 1–4): Cloudflare Workers + D1 + Workers AI (`@cf/google/gemma-4-26b-a4b-it`).
- Suporte a 2 a 4 alternativas por questão, embaralhamento determinístico, rubrica 40/60, Cron `*/10 * * * *`, Painel do Docente (`/admin`), script `sheets/Publicar.gs`, licença MIT e DOI Zenodo (`10.5281/zenodo.25611511`).

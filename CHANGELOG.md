# Changelog

Todas as mudanças relevantes deste projeto são documentadas neste arquivo.
O formato segue [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o versionamento segue [Semantic Versioning](https://semver.org/).

## [1.1.0] — 2026-12-24
### Adicionado
- Feedback formativo imediato (`feedback_formativo`) disparado via `ctx.waitUntil(...)` ao concluir a Etapa 2, sem revelar gabarito antes de `fecha_em`.
- Tema claro verde na interface do estudante (`#eaf4ee`, `#ffffff`, `#cfe3d7`, `#162b22`, `#1f6f54`).
- Endpoint `POST /api/admin/excecoes/:tentativaId/reprocessar` e botão **Reprocessar com IA**.
- Endpoint `POST /api/admin/excecoes/validar-todas` e botão **Validar todas as contestações** com confirmação.
- Tabela agrupada por código do estudante em **Exceções e Contestações** (detalhes abertos somente ao clicar no código).
- Opção B de exportação única para Google Classroom (`formato=classroom`) com colunas `nome_aluno`, `email_aluno` e `codigo_exibicao` em `codigos` (`migracao-etapa5.sql`).
- Script `scripts/calcular-kappa.mjs` para cálculo do kappa ponderado quadrático de Cohen (Etapa 5).
- `THIRD_PARTY_NOTICES.md`, `CHANGELOG.md`, `CONTRIBUTING.md` e workflow de CI no GitHub Actions.

### Alterado
- Mínimo da réplica alterado de 80 para 3 caracteres no frontend, na API e no prompt do avaliador.
- Na Etapa 2 (**Confronto**), o bloco **Questionamento do Platão** foi reposicionado abaixo do enunciado e das alternativas de *Sua decisão final*.
- Avaliador IA (`src/avaliador.js`) endurecido: `max_tokens: 1200`, remoção de `<thought>`/`<think>`, suporte a `reasoning_content`, `response_format: { type: 'json_object' }` com retry automático, conversão de níveis string e truncamento de trechos longos.
- Documentação e aviso de ciência (LGPD) alinhados com a Opção B e réplica de 3 a 800 caracteres.

### Corrigido
- Removidos atributos HTML5 nativos (`minlength`/`required`) em `src/app-html.js` para eliminar tooltips em inglês no Chrome/Edge.
- Corrigidas expressões regulares escapadas em template literal em `src/admin-html.js`.
- Adicionado import ausente de `CRITERIOS_RUBRICA` em `src/worker.js`.

## [1.0.0] — 2026-12-24
### Adicionado
- Versão inicial completa (Etapas 1–4): Cloudflare Workers + D1 + Workers AI (`@cf/google/gemma-4-26b-a4b-it`).
- Suporte a 2 a 4 alternativas por questão, embaralhamento determinístico, rubrica 40/60, Cron `*/10 * * * *`, Painel do Docente (`/admin`), script `sheets/Publicar.gs`, licença MIT e DOI Zenodo (`10.5281/zenodo.25611511`).

# Third-Party Notices

Este projeto (**Platão — Tutor Socrático de Decisões em Administração**) é distribuído sob a [Licença MIT](LICENSE).

## Dependências de desenvolvimento / build (`package.json`)
| Pacote | Repositório / Origem | Licença | Uso |
| :--- | :--- | :--- | :--- |
| `wrangler` (`^4.177.0`) | https://github.com/cloudflare/workers-sdk | MIT / Apache-2.0 | CLI para desenvolvimento local, migrações D1 e publicação na Cloudflare |
| `esbuild` (transitiva via `wrangler`) | https://github.com/evanw/esbuild | MIT | Empacotamento do Worker |
| `workerd` (transitiva via `wrangler`) | https://github.com/cloudflare/workerd | Apache-2.0 | Runtime local de Cloudflare Workers |

## Serviços e modelos externos utilizados em tempo de execução
| Componente | Origem | Termos / Licença |
| :--- | :--- | :--- |
| Cloudflare Workers, D1 e Workers AI | https://developers.cloudflare.com/ | Termos de Serviço Cloudflare (Free tier) |
| Modelo `@cf/google/gemma-4-26b-a4b-it` | https://developers.cloudflare.com/workers-ai/models/ | Licença Gemma / catálogo Cloudflare Workers AI |

## Código de outros repositórios do GitHub
Não há trechos copiados diretamente de outros repositórios de código no repositório principal do Platão. Todos os módulos em `src/`, `sheets/` e `scripts/` foram desenvolvidos especificamente para este projeto, utilizando apenas APIs padrão da Web (`fetch`, Web Crypto API, `Response`) e recursos nativos do Node.js (`node:fs`, `node:assert`, `node:child_process`).

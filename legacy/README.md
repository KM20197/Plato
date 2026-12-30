# Migrações legadas (somente registro histórico)

Estes arquivos (`migracao-v2-para-etapa3.sql` e `migracao-etapa5.sql`) pertencem a etapas anteriores à adoção de `wrangler d1 migrations` e existem **exclusivamente para registro histórico**.

- **Não aplique** estes arquivos sobre um banco gerenciado por `migrations/` (`0001_baseline.sql` em diante).
- Executá-los sobre a cadeia atual provoca erros como `duplicate column name`.
- A única fonte de verdade do schema é a pasta `migrations/` na raiz do repositório, aplicada via:
  ```bash
  npx wrangler d1 migrations apply tutor --local
  ```

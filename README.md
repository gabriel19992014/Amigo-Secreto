# Laço Secreto

Aplicação Next.js para organizar amigo oculto com contas individuais, grupos por convite e resultados privados.

## Executar localmente

Requer Node.js 20.9 ou superior.

```powershell
npm install
npm run dev
```

Abra `http://localhost:3000`. Cada pessoa cria uma conta com e-mail, senha e nome de exibição. Quem cria o grupo compartilha o código de convite; depois que todos entrarem, a pessoa organizadora inicia o sorteio. Os resultados aparecem automaticamente para cada participante.

## Privacidade e dados

- As senhas são armazenadas como hashes scrypt com salt individual; não são salvas em texto puro.
- Os pares do sorteio ficam no servidor. A API entrega a cada conta somente o próprio resultado.
- As sessões usam cookies `HttpOnly`; os resultados continuam associados à conta quando a pessoa entrar novamente.
- O SQLite persiste em `data/amigo-oculto.sqlite` e essa pasta não deve ser apagada se quiser manter os dados.

Este projeto usa SQLite local: execute em um servidor Node.js com armazenamento persistente. Hospedagens serverless ou efêmeras precisam de um banco de dados gerenciado antes de publicar, para que contas e sorteios não se percam entre execuções.

# Processo de continuação — Grupo CC

**Data:** 2026-11-27  
**Pasta do projeto:** `D:\projetos\grupo-cc`  
**Objetivo:** site estático da Grupo CC, com categoria «Representa o Teu Team», página Team, novidades e painel de administração, pronto para publicação em GitHub + Vercel.

---

## 1. O que já está feito no site

### Categoria Team
- Chave interna `team`; etiqueta do chip `Team`; `CAT_LABEL[team] = 'Camisola'`; `CAT_PLURAL[team] = 'Representa o Teu Team'`.
- `catalogo.html?cat=team` mostra os produtos Team (ids 34–47 no estado validado).
- Carrossel/página com etiqueta «Representa o Teu Team · Camisolas, personalizações e kits».
- Link Instagram `https://www.instagram.com/representaoteuteam/` nos detalhes dos produtos Team e no rodapé.
- **Não** foi adicionado o telefone brasileiro `(21)98832-4635`.

### Página `team.html`
- Hero com **um único logótipo** (`assets/team-logo.jpg`, 420×420, `border-radius: 28px`); logótipo pequeno acima do texto removido.
- Kicker/título em Bebas Neue; cartão «Loja por categoria» no `index.html` **sem logótipo** e com a mesma fonte dos outros cartões.
- Serviços, passos «Como funciona», contactos (Rua da Samba, Luanda; WhatsApp `+244 938 109 774`) e modal de detalhes partilhado.
- Link `Team` adicionado depois de `Ouro` no menu e rodapé de `index.html`, `catalogo.html`, `ouro.html`, `team.html`.

### Novidades
- Slides atualizados com as imagens indicadas pelo utilizador:
  - `novo-1` (iPhone 17 Pro) → `assets/iphone-18-pro-max-novidade.png` (imagem «Apple iPhone 17 Pro 256 GB»).
  - `novo-5` (iPhone 18 Pro Max) → `assets/iphone-17-pro-novidade.png` (mockup Figma «Free iPhone 18 Pro»).
  - `novo-6` (iPhone Duo) → `assets/iphone-duo-novidade.png`.
- Autoplay do carrossel de novidades: **3500 ms** (3,5 s).
- Ficheiros de imagem em `assets/` incluem ainda `iphone-18-pro-novidade.png`, `iphone-18-pro-max-novo.png`, etc. — preservar; alguns podem estar temporariamente não usados.

### Pesquisa e catálogo
- Pesquisa global: ao escrever, repõe a categoria em `all`; pesquisa nome/spec/label/plural/condição/preço; inclui `NOVELTIES` deduplicadas; `Enter` faz blur e scroll para resultados.
- Produtos com `image` usam foto; sem imagem usam a arte SVG genérica em `js/main.js`.

### Painel de administração (já existente)
- `admin.html`, `css/admin.css`, `js/admin.js`, `js/store.js`.
- Login local: nome fixo `grupocc.ao`; palavra-passe definida no primeiro acesso.
- Dados guardados em `localStorage` **do browser** (não são partilhados entre dispositivos nem servidor). Isto é importante após publicar no Vercel: o painel edita apenas o browser onde é usado.
- Três cliques no logótipo do cabeçalho abrem o painel.
- Acesso a produtos, novidades, contactos, visibilidade, utilizadores e pedidos.

### Validação já executada
- `node --check js/main.js` (e restantes scripts) sem erros.
- Testes CDP em `catalogo.html?cat=team`, `catalogo.html`, `team.html`, `index.html`: contagens corretas, modal, pesquisa, responsivo 1366/1024/720/390 px, sem overflow horizontal; claro/escuro.
- Servidor local usado nos testes: `http://127.0.0.1:8131`; Chrome headless com CDP na porta `9340`.

---

## 2. Estado atual do Git (ponto exato onde ficámos)

- **Git não está no PATH do sistema.** Usar o executável portátil:
  `D:\ferramentas\git\cmd\git.exe` (versão 2.56.1.windows.1).
- Foi adicionada a exceção global:
  `git config --global --add safe.directory D:/projetos/grupo-cc`
  (necessária porque o sistema de ficheiros não regista proprietário).
- Repositório inicializado com `git init -b main` → ramo **`main`**.
- Identidade **local** do repositório: `Grupo CC <admin@grupocc.ao>` (temporária; alterável com `git config user.name` / `user.email`).
- Commit inicial criado:
  - Hash: `6572544ff9170e2160df3a6574d832e2c709e051`
  - Mensagem: `feat: update team category, novelities, team page, responsive, logos, etc. — v20261127b`
  - 65 ficheiros, 6057 inserções.
- Segundo commit (alterações posteriores + este ficheiro):
  - Hash: consultar com `git log -2 --oneline` (é o commit mais recente).
  - Mensagem: `chore: include latest UI, cache updates and continuation notes v20261129a`
  - 8 ficheiros: `admin.html`, `catalogo.html`, `css/admin.css`, `css/style.css`, `index.html`, `ouro.html`, `team.html`, `PROCESSO-CONTINUACAO.md`.
  - Inclui cache `?v=20261129a`, ajuste de viewport e remoção de `page-pad` no `team.html`.
- **Estado local:** `git status --porcelain` devolve 0 linhas (árvore de trabalho limpa); 66 ficheiros versionados.
- Remote configureado:
  - `origin` → `https://github.com/valdimirofortonato-cmyk/Grupocc.git`
- Gestor de credenciais: `credential.helper = manager` (Git Credential Manager 2.9.1), substituindo o `helper-selector` global que abria um menu e bloqueava o push.
  - Para o GCM funcionar, o PATH da shell precisa de incluir:
    `D:\ferramentas\git\cmd;D:\ferramentas\git\ucrt64\bin`

### Push (concluído com sucesso)
- Autenticação feita via Git Credential Manager (`credential.helper = manager`); não há chaves SSH nem GitHub CLI.
- O repositório remoto já continha um commit inicial (`4a009b5 Create teste.txt`, com o ficheiro `Grupo-cc/teste.txt`). Foi integrado com:
  `git merge origin/main --allow-unrelated-histories --no-edit` (sem conflitos; ficheiro do utilizador preservado).
- `git push -u origin main` concluído: `4a009b5..6068946 main -> main`.
- `main` passou a tracking de `origin/main`; `git status` limpo.

> ⚠️ Erro já encontrado e explicado: copiar os comandos com os placeholders literais `<utilizador>/<repo>` falha em PowerShell porque `<` é operador de redireção. Usar sempre o URL real.

---

## 3. Comandos para retomar

Abrir PowerShell na pasta `D:\projetos\grupo-cc` e executar:

```powershell
$env:PATH = "D:\ferramentas\git\cmd;D:\ferramentas\git\ucrt64\bin;" + $env:PATH
git -C D:/projetos/grupo-cc status --short --branch
git -C D:/projetos/grupo-cc remote -v
git -C D:/projetos/grupo-cc push -u origin main
```

Se o push já tiver corrido com sucesso, `git branch -vv` deve mostrar `main` a seguir `[origin/main]`.

Para confirmar o commit remoto:
```powershell
git -C D:/projetos/grupo-cc ls-remote origin refs/heads/main
```
(Deve devolver o hash `6572544...` ou mais recente.)

---

## 4. Próximos passos

1. **Push já concluído** — o código está no GitHub. Para futuras atualizações: editar, commitar e fazer `git push` (o tracking já está configurado).
2. **Publicar no Vercel:**
   - Vercel → *New Project* → *Import from Git* → GitHub → repositório `Grupocc`.
   - É site estático: **sem build command**; framework “Other”; raiz do projeto = `./`.
   - Deploy automático a cada push em `main`.
3. **Este ficheiro `PROCESSO-CONTINUACAO.md` já está incluído no commit `3966280`.** Não é necessário novo commit; basta fazer o push dos dois commits.
4. **Fluxo para futuras alterações:**
   - Editar os ficheiros em `D:\projetos\grupo-cc`.
   - Validar: `node --check js/main.js` (e `js/admin.js`, `js/store.js`, `js/ouro.js`).
   - Testar em browser (servidor local + CDP) quando relevante.
   - `git add .` → `git commit -m "..."` → `git push`.
   - O Vercel atualiza o site automaticamente.

---

## 5. Notas importantes a não perder

- Projeto **não era** um repositório Git antes desta sessão; todo o histórico começa no commit `6572544`.
- Não fazer overwrite das adições do utilizador: produtos Team ids 28–47, iPhone id 33/48/49, novidades `novo-5`/`novo-6`, página `ouro.html`, ficheiros `admin.*`/`store.js`.
- Preços são valores de exemplo em Kz; WhatsApp principal `244938109774`.
- Cache: conferir as versões `?v=` nos HTML antes de alterar CSS/JS; se necessário, fazer bump para forçar atualização nos browsers.
- As instruções do projeto (`AGENTS.md`) exigem confirmar caminho antes de criar/escrever ficheiros e responder em português (Portugal).

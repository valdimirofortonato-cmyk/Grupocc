# Grupo CC — Apple World · Site

Site da **Grupo CC** ([@grupo_cc_oficial](https://www.instagram.com/grupo_cc_oficial/)): iPhones, MacBooks, AirPods, acessórios Apple e camisolas de clubes — produto novo e usado, compra & venda - e compra de ouro.

## Como abrir

Basta abrir `index.html` no browser (não precisa de servidor nem de instalar nada):

```
D:\projetos\grupo-cc\index.html
```

## Estrutura

```
grupo-cc/
├── index.html        → Landing (hero, categorias, sobre, Instagram, contactos)
├── catalogo.html     → Montra: carrossel de novidades, pesquisa, filtros por categoria, cartões de produto
├── ouro.html         → Compra de ouro: cotação por WhatsApp
├── css/style.css     → Design system (tech minimalista, modo claro/escuro)
├── js/main.js        → Tema, menu mobile, reveal on scroll, catálogo interativo, carrossel de novidades e detalhe do produto
├── js/ouro.js        → Formulário de cotação de ouro que abre o WhatsApp com a mensagem preenchida
├── assets/            → logótipo real, favicon, iPhones em PNG e fotografias dos produtos em `assets/produtos/`; camisolas ilustradas em SVG no `js/main.js`
└── README.md
```

## Funcionalidades (Parte 1 — Interface)

- **Logótipo real da Grupo CC**: símbolo **G** no cabeçalho (inverte para branco no tema escuro) e logótipo completo com o subtítulo «Tecnologia, Roupas & Cosméticos» no rodapé; favicon gerado a partir da mesma marca.
- **iPhones em destaque**: hero com o trio iPhone 17 Pro Max (prata, laranja e azul); cartões/carrossel com o 17 Pro Max azul; carrossel de novidades com o iPhone 18 Pro Burgundy — todos em PNG transparente (`assets/iphone-17-pro-max-*.png` e `assets/iphone-18-pro-burgundy.png`).
- **Estilo ELECTOVA**: e-commerce tech minimalista — monocromático (prata/preto/branco), tipografia fina em maiúsculas, barra de anúncio preta, navbar com logótipo centrado, hero em gradiente prateado com telefones flutuantes e onda, cartões em tiles cinzentos e cantos discretos.
- **Botões "liquid glass"**: pills translúcidas com brilho especular no topo, borda luminosa, sombras suaves e glow interior — aplicadas aos CTAs, botões de ícone, filtros do catálogo e botões do detalhe do produto, com variantes próprias para o modo escuro.
- **Modo claro / escuro** com alternância no canto superior direito (a escolha fica guardada no browser).
- **Carrosséis "motion cards" por categoria** no catálogo (`#explorar`): cartão central em gradiente com nome, especificação, preço e «Ver detalhes»; cartões laterais a espreitar nos cantos; o primeiro clique num cartão lateral destaca-o e centra-o, o segundo clique (no cartão ativo) abre o detalhe do produto; pill de paginação por baixo; navegação por clique, teclado (← → e Enter) e gesto de deslize. A página `team.html` usa a mesma vitrina, mas apenas com as camisolas da categoria Team.
- **Carrossel «Novidade em loja»** no topo da montra: um produto de cada vez com transição suave e troca automática a cada 5 s; dots compactos e contador (sem setas nem botão de pausa); rotação contínua enquanto visível, suspensa apenas com o separador oculto ou o bloco filtrado; desligado em `prefers-reduced-motion`; navegação por teclado e gesto; CTA «Quero este» para os contactos.
- **Preços em Kz** em toda a montra — grelha, carrosséis por categoria, novidades e modal de detalhe.
- **Imagens dos 22 produtos Apple** nos cartões da grelha, nas vitrinas por categoria e no modal, com PNG transparente e sombra suave; a grelha usa 3 colunas no desktop. A categoria **Representa o Teu Team** usa fotografias reais em todos os produtos (seleções e clubes).
- **Catálogo interativo**: pesquisa com normalização de acentos, filtros por chips (`?cat=iphones` funciona a partir dos cartões da landing), contagem de resultados, estado vazio e cartões clicáveis para ver detalhes. Ao escolher uma categoria, aparece primeiro o carrossel dessa categoria e só depois os produtos; com apenas pesquisa, os resultados ficam diretamente abaixo da barra; «Todos» repõe a montra completa. A categoria **Representa o Teu Team** (`?cat=team`) vende camisolas de clubes, personalizações e kits infantis, com tamanhos e disponibilidade a confirmar antes da encomenda.
- **Detalhe do produto em modal**: ao clicar num cartão do carrossel ou da grelha, abre um painel com imagem, estado, preço, características, descrição e botões «Comprar no WhatsApp» / «Perguntar disponibilidade»; fecha com X, Escape ou clique fora.
- **Formulário de contacto** em modo demonstração (mostra toast de confirmação; não envia emails).
- **Compra de ouro**: nova aba «Ouro» com cartão escuro e botão dourado no estilo da referência; o formulário pede tipo de peça, quilates, peso e contacto e abre o WhatsApp como mensagem de cotação preenchida; inclui passos de acompanhamento e o aviso de avaliação presencial.
- Tipografia *Inter* (200–700), com títulos finos em maiúsculas; paleta monocromática com prata, preto e branco.
- Responsivo: mobile, tablet e desktop · `prefers-reduced-motion` respeitado · navegação por teclado visível.
- **Movimento refinado**: transições suaves com easing consistente (`--ease`), navbar que compacta ao fazer scroll, sublinhado animado nos links, telefones do hero que reagem ao hover, cartões do catálogo a entrar em cascata, ticker que pausa ao passar o rato e carrossel com transições leves.

## Dados de exemplo — a substituir pelos reais

| O quê | Onde |
|---|---|
| Morada | `index.html` → secção Contactos (Rua da Samba, defronte a Administração, Luanda, Angola) |
| Telefone / WhatsApp (+244 938 109 774 · +244 941 569 610) | `index.html` → secção Contactos; WhatsApp do catálogo em `js/main.js` → `WHATSAPP_NUMBER` (`244938109774`) |
| WhatsApp da cotação de ouro | `js/ouro.js` → `WHATSAPP_NUMBER` (`244938109774`) |
| Horário | `index.html` → secção Contactos |
| Produtos, preços (Kz) e stock | `js/main.js` → array `PRODUCTS` |
| Novidades em destaque | `js/main.js` → array `NOVELTIES` |
| Fotografias reais dos produtos | `assets/produtos/` (integradas em `js/main.js` → `image` de cada produto) |

> Preços de exemplo em **Kz** (conversão provisória a 1 € = 1 000 Kz). Substituir pelos valores reais antes de publicar.

## Próximas partes

1. **Parte 1 — Interface** ✔ (esta versão)
2. Parte 2 — Dados reais + fotografias dos produtos (fotografias integradas; faltam confirmar dados e stock)
3. **Parte 3 — Detalhe do produto** ✔ (modal com imagem, estado, preço, características, descrição e contacto WhatsApp)
4. Parte 4 — Encomenda real (WhatsApp com mensagem pré-preenchida / formulário ligado a email)
5. Parte 5 — SEO, Open Graph, publicação (GitHub Pages / Netlify / domínio próprio)
6. **Parte 6 — Compra de ouro** ✔ (aba com formulário de cotação por WhatsApp)

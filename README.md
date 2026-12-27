# Soares Açaí: cardápio digital

Site estático em React, Vite e TypeScript. O pedido é montado no site e segue pelo WhatsApp da loja, onde o cliente confirma o envio.

## Usar

```bash
npm install
npm run dev        # desenvolvimento
npm run build      # gera dist/, pronto para publicar
```

Publique o conteúdo de `dist/` em qualquer hospedagem estática **com compressão gzip ou brotli** (a maioria já vem assim). Sem compressão a abertura fica mais lenta.

### Endereço publicado

<https://yofernandesz.github.io/Soares-A-a-/>

Cada envio para a branch `main` roda os testes, compila e publica sozinho (`.github/workflows/publicar.yml`). Se um teste falhar, o site no ar continua como estava.

Em Settings > Pages, o campo **Source** precisa estar em **GitHub Actions**. Em "Deploy from a branch" o GitHub publica o código sem compilar e a página abre em branco.

## Atualizar preços, produtos e disponibilidade

O site **não** acompanha a Brendi sozinho: os preços são uma fotografia do dia da importação (a data aparece no rodapé). Quando a loja mudar algo:

```bash
npm run importar   # lê o cardápio oficial, baixa e otimiza as fotos
npm run validar    # confere preços, limites, grupos e imagens
npm run build
```

Depois envie as mudanças de `src/data` e `public/fotos` para a `main`: o site se atualiza em poucos minutos.

- Leia os avisos do `importar`: ele mostra o que não aparece no site e por quê.
- As promoções do dia mudam todo dia. Para mostrá-las corretamente, importe diariamente.
- Se a rede exigir proxy: `NODE_USE_ENV_PROXY=1 npm run importar`.
- Também aceita uma página salva: `node scripts/importar.mjs pagina.html`.
- `src/data/catalogo.json` é gerado. Edições manuais ali se perdem na próxima importação. Nomes, descrições, categorias e recortes ficam em `scripts/ajustes.mjs`.
- Recorte novo sem fundo: salve o PNG em `scripts/recortes/cut-nome.png` e use `cutout: 'nome'` nos ajustes.

## Painel administrativo

Fica em `/admin/`. Os únicos perfis do site são os de administradores, que podem mudar descrições, valores e observações. Clientes não têm conta. A configuração está em [docs/painel.md](docs/painel.md); enquanto `src/data/firebase.json` estiver vazio, o painel fica desligado e o cardápio usa só o catálogo importado.

O que é salvo no painel vale por cima do catálogo e **não se perde** quando você importa de novo. Se a Brendi mudar um preço que foi editado no painel, continua valendo o do painel até alguém tocar em "Original".

## Onde fica cada coisa

| Pasta | Conteúdo |
| --- | --- |
| `src/data` | catálogo em JSON, preços em centavos |
| `src/lib` | regras: preço, limites, sacola, horário, entrega, mensagem do WhatsApp |
| `src/components` | telas do cardápio |
| `src/admin`, `admin/` | painel administrativo |
| `firestore.rules` | quem pode ler e gravar as edições |
| `src/styles` | `base`, `home` e `panels` |
| `scripts` | importação, ajustes editoriais e capturas |
| `tests` | regras, catálogo, navegação, compra de todos os produtos, Lighthouse |

## Testar

```bash
npm test                                              # regras e catálogo
npm run build:demo && npx vite preview --outDir dist-demo --port 4180
npm run test:e2e                                      # navegação, usa a porta 4180

node tests/servidor.mjs dist 4181                     # site oficial com gzip
node tests/oficial.mjs                                # compra cada produto e confere o valor
node tests/lighthouse.mjs http://localhost:4181/
```

O painel é testado com o emulador do Firebase (Java 21 ou mais novo):

```bash
npx firebase-tools@14 emulators:start --only auth,firestore --project demo-soares
npm run build:painel && node tests/servidor.mjs dist-painel 4184
npm run test:painel
```

O modo demo usa produtos fictícios e mostra uma faixa amarela. **Nunca publique `dist-demo` nem `dist-painel`.**

## Limites conhecidos

- O pedido não entra no painel da Brendi: não há integração. Ligar os dois exige autorização e acesso oficial da plataforma.
- Não há pagamento online. Pix, dinheiro e cartão são combinados com a loja.
- A taxa depende da distância e é confirmada pela loja; o site mostra as faixas.
- A sacola fica no aparelho por 3 dias. Os preços são recalculados sempre pelo catálogo atual.
- O copo do configurador é ilustrativo e está identificado assim.
- Desempenho medido em laboratório. Dados de uso real só existem depois de publicar.

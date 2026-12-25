# Site da PL Net Telecom

Site estático, sem dependências. O texto fica em `conteudo/` e o `build.mjs` gera a pasta `dist/`.

## Mudar o conteúdo

Edite pelo próprio GitHub (abra o arquivo e clique no lápis). Ao salvar na `main`, o site é publicado de novo.

| O que mudar | Arquivo |
| --- | --- |
| WhatsApp, cidades, endereço, horário, CNPJ, domínio | `conteudo/site.json` |
| Planos e preços | `conteudo/planos.json` |
| Promoções | `conteudo/promocoes.json` |
| Por que escolher a PL Net (cards) | `conteudo/vantagens.json` |
| Posts do Instagram | `conteudo/instagram.json` |
| Dúvidas frequentes | `conteudo/duvidas.json` |

**Promoções.** `valida_ate` aparece no site e tira a promoção do ar depois da data. `sai_do_ar` só tira do ar, sem mostrar a data. Use o formato `2027-01-31`. Para pôr uma foto, salve em `src/assets/` e acrescente `"imagem": "nome.webp"`. Se não houver promoção, a seção avisa e mostra o menor preço.

**Instagram.** Salve a imagem quadrada do post em `src/assets/instagram/` e coloque o item novo no topo da lista. Aparecem os seis primeiros.

**Horário.** Escreva em `site.json` como `"das 7h às 20h"`. Ele aparece no card de suporte, na ajuda e no contato.

**Planos.** Em `usos`, o primeiro item de cada par é o nome de um ícone da pasta `src/icones/`. O tempo de download e o seletor da abertura são calculados sozinhos.

## Publicar

1. Leve este código para a `main`.
2. Em Settings > Pages, escolha **GitHub Actions** em Source. Repositório privado exige um plano pago do GitHub; no gratuito, o repositório precisa ser público.
3. Rode o fluxo "Publicar site" na aba Actions, se ele não rodar sozinho.

## Quando tiver o domínio

1. Em `conteudo/site.json`, preencha `dominio` (exemplo: `"www.plnettelecom.com.br"`). Isso libera o site para o Google, que até lá fica bloqueado de propósito para o endereço provisório não ser indexado.
2. Informe o mesmo domínio em Settings > Pages > Custom domain. No Registro.br, crie um CNAME de `www` para `gianbs.github.io`.
3. Cadastre o site no [Google Search Console](https://search.google.com/search-console), cole o código em `google_verificacao` e envie `sitemap.xml`.
4. Crie o [Perfil da Empresa no Google](https://business.google.com) com o mesmo nome, telefone e endereço do site, e peça avaliações aos clientes. É o que mais pesa em buscas como "internet em [cidade]".
5. Preencha a `rua` em `endereco`, se houver loja. Os nomes em `cidades` entram no título, na descrição e nos dados que o Google lê.

## Rodar no computador

```bash
npm run dev
```

Abre em http://localhost:8080. Precisa de Node 20 ou mais novo e Python 3.

## Créditos

Fotos do Pexels (abertura, por Tessy Agbonome) e do Unsplash. Fonte Red Hat (Display e Text), licença OFL. Ícones Lucide, licença ISC.

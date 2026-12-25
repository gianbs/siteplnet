// Gera o site estático em dist/ a partir dos arquivos de conteudo/.
// Uso: node build.mjs   (sem dependências)
import { readFileSync, writeFileSync, rmSync, mkdirSync, cpSync, existsSync } from 'node:fs';

const raiz = new URL('.', import.meta.url);
const texto = (c) => readFileSync(new URL(c, raiz), 'utf8');
const json = (c) => JSON.parse(texto(`conteudo/${c}.json`));

const site = json('site');
const planos = json('planos');
const promocoes = json('promocoes');
const posts = json('instagram');

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const reais = (n) => n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dataLonga = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const listar = (a) => new Intl.ListFormat('pt-BR').format(a.map(String));

// Endereço público: domínio próprio > endereço do GitHub Pages > padrão
const dominio = site.dominio.replace(/^https?:\/\//, '').replace(/\/+$/, '');
const url = (dominio ? `https://${dominio}` : process.env.SITE_URL || 'https://gianbs.github.io/siteplnet').replace(/\/+$/, '');

const zap = (msg) => `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(msg)}`;
const insta = `https://www.instagram.com/${site.instagram}/`;
const menorPreco = Math.min(...planos.map((p) => p.preco));
const velocidades = listar(planos.map((p) => p.mega));
const onde = site.cidades.length ? `em ${listar(site.cidades)}` : `no ${site.regiao}`;
const frasePlanos = `Os planos de fibra óptica são ${listar(planos.map((p) => `${p.mega} Mega por R$ ${reais(p.preco)} ao mês`))}.`;

const duvidas = json('duvidas').map((d) => ({
  pergunta: d.pergunta,
  resposta: d.resposta.replace('{whatsapp}', site.whatsapp_visivel).replace('{planos}', frasePlanos),
}));

const hoje = new Date().toISOString().slice(0, 10);
const fimDe = (p) => p.sai_do_ar || p.valida_ate || '';
const promosNoAr = promocoes.filter((p) => !fimDe(p) || fimDe(p) >= hoje);

const icone = (n) => texto(`src/assets/icone-${n}.svg`).replace(/<title>.*?<\/title>/, '').replace('<svg ', '<svg class="icone" aria-hidden="true" focusable="false" ').replace(' role="img"', '');
const ZAP = icone('whatsapp');
const IG = icone('instagram');

const foto = (nome, alt, sizes, extra = 'loading="lazy"') => `<picture>
<source type="image/avif" srcset="assets/fotos/${nome}-640.avif 640w, assets/fotos/${nome}-1280.avif 1280w" sizes="${sizes}">
<img src="assets/fotos/${nome}-1280.webp" srcset="assets/fotos/${nome}-640.webp 640w, assets/fotos/${nome}-1280.webp 1280w" sizes="${sizes}" width="1280" height="853" alt="${esc(alt)}" decoding="async" ${extra}></picture>`;

// Mosaico: os quadrados do logo recortam a foto. '.' mostra a foto; as letras cobrem com cor.
const CORES = { f: 'var(--fundo)', a: 'var(--amarelo)', b: 'var(--branco)', c: 'var(--azul)', r: 'var(--rosa)' };
function mosaico(linhas, animado = false) {
  const h = linhas.length, w = linhas[0].length;
  let fixos = '', moveis = '';
  linhas.forEach((l, y) => [...l].forEach((ch, x) => {
    if (ch !== '.') fixos += `<rect x="${x}" y="${y}" width="1.01" height="1.01" fill="${CORES[ch]}"/>`;
    if (animado) moveis += `<rect class="px px${(x * 7 + y * 5) % 3}" x="${x}" y="${y}" width="1.01" height="1.01" style="animation-delay:${(x + (h - y)) * 42 + ((x * 13 + y * 17) % 5) * 28}ms"/>`;
  }));
  return `<svg class="mosaico" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true" shape-rendering="crispEdges">${moveis}${fixos}</svg>`;
}
const degrau = (classe) => `<svg class="degrau ${classe}" viewBox="0 0 8 3" aria-hidden="true" shape-rendering="crispEdges"><path d="M0 1h1v1H0zM1 2h1v1H1zM3 3V2h1V1h1v1h1V0h1v1h1v2z"/></svg>`;

const htmlPlanos = planos.map((p) => `
<li class="plano plano-${p.cor}" data-mega="${p.mega}">
  <div class="parede" aria-hidden="true">${'<span></span>'.repeat(p.mega / 25)}</div>
  <div class="plano-texto">
    <p class="combina">Combina com a sua casa</p>
    <h3>${p.mega} Mega</h3>
    <p class="preco">R$ ${reais(p.preco)} <span>por mês</span></p>
    <p class="para">${esc(p.para)}</p>
    <a class="botao" href="${zap(`Olá! Quero contratar o plano de ${p.mega} Mega da PL Net.`)}">${ZAP}Pedir ${p.mega} Mega</a>
  </div>
</li>`).join('');

const aparelhos = [
  ['tv', 'TVs', 'TV', 25, 1], ['celular', 'Celulares', 'celular', 5, 3],
  ['computador', 'Computadores', 'computador', 10, 1], ['videogame', 'Videogames', 'videogame', 10, 0],
];
const htmlAparelhos = aparelhos.map(([id, rotulo, um, mega, n]) => `
<div class="aparelho" role="group" aria-label="${rotulo}" data-mega="${mega}">
  <span class="aparelho-nome">${rotulo}</span>
  <button type="button" data-passo="-1" aria-label="Tirar ${um}">&minus;</button>
  <output id="n-${id}">${n}</output>
  <button type="button" data-passo="1" aria-label="Pôr mais ${um}">+</button>
</div>`).join('');

const htmlPromos = promosNoAr.map((p) => {
  const [int, cent] = reais(p.preco).split(',');
  return `
<li class="promo" data-fim="${fimDe(p)}">
  ${p.imagem ? `<img src="assets/${esc(p.imagem)}" alt="" loading="lazy">` : ''}
  <div class="promo-texto">
    <h3>${esc(p.titulo)}</h3>
    <p>${esc(p.texto)}</p>
    ${p.valida_ate ? `<p class="validade">Vale até ${dataLonga(p.valida_ate)}.</p>` : ''}
  </div>
  <div class="promo-preco">
    <p class="cifra"><span class="rs">R$</span>${int}<span class="cent">,${cent}</span></p>
    <p>${esc(p.periodo)}</p>
    <a class="botao" href="${zap(`Olá! Vi no site a promoção "${p.titulo}" e quero participar.`)}">${ZAP}Quero esta promoção</a>
  </div>
</li>`;
}).join('');

const htmlPosts = posts.slice(0, 6).map((p) => `
<li><a href="${esc(p.link)}" target="_blank" rel="noopener">
  <img src="assets/instagram/${esc(p.imagem)}" width="640" height="640" alt="" loading="lazy" decoding="async">
  <span class="post-titulo">${esc(p.titulo)}</span>
  <time datetime="${p.data}">${dataLonga(p.data)}</time>
</a></li>`).join('');

const titulo = `${site.nome}: internet fibra óptica ${onde}`;
const descricao = `Internet fibra óptica ${onde} a partir de R$ ${reais(menorPreco)} por mês. Planos de ${velocidades} Mega. Contrate pelo WhatsApp ${site.whatsapp_visivel}.`;

const e = site.endereco;
const temEndereco = Boolean(e.rua && e.cidade);
const area = site.cidades.length
  ? site.cidades.map((c) => ({ '@type': 'City', name: c, containedInPlace: { '@type': 'State', name: 'Ceará' } }))
  : { '@type': 'State', name: 'Ceará' };
const dados = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': temEndereco ? 'LocalBusiness' : 'Organization', '@id': `${url}/#empresa`,
      name: site.nome, alternateName: site.nome_curto, url: `${url}/`, logo: `${url}/assets/icone-512.png`, image: `${url}/assets/compartilhar.png`,
      telephone: `+${site.whatsapp}`, sameAs: [insta], areaServed: area,
      contactPoint: { '@type': 'ContactPoint', telephone: `+${site.whatsapp}`, contactType: 'customer service', availableLanguage: 'pt-BR' },
      ...(temEndereco && { address: { '@type': 'PostalAddress', streetAddress: e.rua, addressLocality: e.cidade, addressRegion: e.uf, postalCode: e.cep, addressCountry: 'BR' } }),
    },
    { '@type': 'WebSite', '@id': `${url}/#site`, url: `${url}/`, name: site.nome, inLanguage: 'pt-BR', publisher: { '@id': `${url}/#empresa` } },
    {
      '@type': 'Service', name: 'Internet fibra óptica', serviceType: 'Provedor de internet', provider: { '@id': `${url}/#empresa` }, areaServed: area,
      offers: planos.map((p) => ({ '@type': 'Offer', name: `Plano ${p.mega} Mega`, price: p.preco.toFixed(2), priceCurrency: 'BRL', url: `${url}/#planos` })),
    },
    { '@type': 'FAQPage', mainEntity: duvidas.map((d) => ({ '@type': 'Question', name: d.pergunta, acceptedAnswer: { '@type': 'Answer', text: d.resposta } })) },
  ],
};

const cabeca = (t, d, indexar) => `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t)}</title>
<meta name="description" content="${esc(d)}">
<meta name="robots" content="${indexar ? 'index, follow, max-image-preview:large' : 'noindex'}">
<meta name="theme-color" content="#ffffff">`;

const pagina = `<!doctype html>
<html lang="pt-BR">
<head>
${cabeca(titulo, descricao, Boolean(dominio))}
<link rel="canonical" href="${url}/">
${site.google_verificacao ? `<meta name="google-site-verification" content="${esc(site.google_verificacao)}">` : ''}
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="${esc(site.nome)}">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descricao)}">
<meta property="og:url" content="${url}/">
<meta property="og:image" content="${url}/assets/compartilhar.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="assets/icone-32.png" sizes="32x32" type="image/png">
<link rel="icon" href="assets/icone.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="assets/icone-180.png">
<link rel="manifest" href="site.webmanifest">
<link rel="preload" href="assets/fontes/besley-italico.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="estilo.css">
<script type="application/ld+json">${JSON.stringify(dados).replace(/</g, '\\u003c')}</script>
<script src="app.js" defer></script>
</head>
<body>
<a class="pular" href="#conteudo">Pular para o conteúdo</a>
<header class="topo">
  <div class="largura topo-linha">
    <a class="marca" href="#inicio" aria-label="${esc(site.nome)}, início"><img src="assets/logo.svg" width="58" height="57" alt=""></a>
    <button class="menu-botao" type="button" aria-expanded="false" aria-controls="menu">Menu</button>
    <nav id="menu" class="menu" aria-label="Principal">
      <a href="#planos">Planos</a>
      <a href="#promocoes">Promoções</a>
      <a href="#instagram">Instagram</a>
      <a href="#suporte">Suporte</a>
      <a href="#contato">Contato</a>
    </nav>
    <a class="botao topo-zap" href="${zap('Olá! Vim pelo site da PL Net.')}">${ZAP}${site.whatsapp_visivel}</a>
  </div>
</header>

<main id="conteudo">
<section class="abertura" id="inicio">
  <div class="abertura-texto">
    <h1>Fibra óptica em casa a partir de R$&nbsp;${reais(menorPreco)} por mês</h1>
    <p>Planos de ${velocidades} Mega ${onde}. Mande seu endereço e a gente confere se a rede chega até você.</p>
    <div class="acoes" id="acoes">
      <a class="botao botao-amarelo" href="${zap('Olá! Quero saber se a PL Net atende o meu endereço.')}">${ZAP}Consultar meu endereço</a>
      <a class="botao botao-linha" href="#planos">Comparar planos</a>
    </div>
  </div>
  <div class="abertura-foto">
    ${foto('futebol', 'Duas pessoas com controles de videogame jogando futebol na TV da sala', '(min-width: 900px) 50vw, 100vw', 'fetchpriority="high"')}
    ${mosaico([
      'ffffcf......', 'fffcf.......', 'ffff........', 'fffb........', 'fbf.....b...',
      'ffb.........', 'fa..........', 'ffa.........', 'af..........', 'fa..........'], true)}
  </div>
</section>

<section class="planos" id="planos">
  <div class="largura">
    <h2>Quantos Mega a sua casa usa?</h2>
    <div class="planos-grade">
      <form class="medidor" id="medidor" aria-label="Aparelhos ligados ao mesmo tempo">
        <p>Conte o que fica ligado ao mesmo tempo.</p>
        ${htmlAparelhos}
        <p class="resultado" id="resultado" role="status"></p>
        <p class="nota">Cada quadrado vale 25 Mega. Os pretos são o uso da sua casa e os coloridos são a folga. É uma estimativa, com TV em 4K.</p>
      </form>
      <ul class="planos-lista">${htmlPlanos}</ul>
    </div>
  </div>
</section>

<section class="promocoes" id="promocoes">
  ${degrau('degrau-amarelo')}
  <div class="largura">
    <h2>Promoções</h2>
    <ul class="promo-lista">${htmlPromos}</ul>
    <p class="sem-promo" id="sem-promo"${promosNoAr.length ? ' hidden' : ''}>Nenhuma promoção no ar agora. Os planos continuam a partir de R$ ${reais(menorPreco)} por mês.</p>
    <p class="promo-aviso">As próximas também saem no Instagram. <a href="${insta}" target="_blank" rel="noopener">Seguir @${site.instagram}</a></p>
  </div>
</section>

<section class="contratar" id="contratar">
  <div class="largura contratar-grade">
    <div class="contratar-foto">
      ${foto('tecnico', 'Técnico de capacete e luvas trabalhando em uma caixa de ligação na parede', '(min-width: 900px) 46vw, 100vw')}
      ${mosaico(['.........ff', '..........f', '...........', '...........', '...........', 'a..........', 'ff.........', 'ffr........'])}
    </div>
    <div>
      <h2>Do primeiro oi até a internet ligada</h2>
      <ol class="passos">
        <li><h3>Mande seu endereço</h3><p>Pode ser a localização do WhatsApp ou o nome da rua com um ponto de referência.</p></li>
        <li><h3>Receba a resposta</h3><p>A equipe confere se a fibra chega até a sua casa e tira dúvidas sobre os planos.</p></li>
        <li><h3>Combine a instalação</h3><p>Escolha o plano e acerte o dia da visita pela própria conversa.</p></li>
      </ol>
    </div>
  </div>
</section>

<section class="instagram" id="instagram">
  <div class="largura">
    <div class="instagram-cabeca">
      <h2>Posts recentes no Instagram</h2>
      <a class="botao botao-branco" href="${insta}" target="_blank" rel="noopener">${IG}Abrir @${site.instagram}</a>
    </div>
    <ul class="posts">${htmlPosts}</ul>
  </div>
</section>

<section class="suporte" id="suporte">
  <div class="largura suporte-grade">
    <div>
      <h2>A internet parou? Comece por aqui</h2>
      <ol class="passos">
        <li><h3>Olhe as luzes do aparelho</h3><p>Se a luz marcada como LOS estiver vermelha, o problema está na fibra. Pule os outros passos e chame o suporte.</p></li>
        <li><h3>Desligue da tomada por 30 segundos</h3><p>Ligue de novo e espere uns dois minutos até as luzes firmarem.</p></li>
        <li><h3>Teste perto do roteador</h3><p>Se funcionar de perto e falhar longe, o que está fraco é o sinal do Wi-Fi.</p></li>
      </ol>
      <a class="botao" href="${zap('Olá! Sou cliente da PL Net e preciso de suporte. Já reiniciei o aparelho.')}">${ZAP}Chamar o suporte</a>
    </div>
    <div class="duvidas">
      <h2>Dúvidas frequentes</h2>
      ${duvidas.map((d) => `<details><summary>${esc(d.pergunta)}</summary><p>${esc(d.resposta)}</p></details>`).join('\n      ')}
    </div>
  </div>
</section>

<section class="contato" id="contato">
  ${degrau('degrau-azul')}
  <div class="largura contato-grade">
    <div>
      <h2>Fale com a PL Net</h2>
      <a class="numero" href="${zap('Olá! Vim pelo site da PL Net.')}">${site.whatsapp_visivel}</a>
      <p>Vendas e suporte atendem pelo WhatsApp neste número.${site.horario ? ` ${esc(site.horario)}` : ''}</p>
      ${temEndereco ? `<address>${esc(e.rua)}, ${esc(e.cidade)}, ${esc(e.uf)}</address>` : ''}
      ${site.cidades.length ? `<p>Atendemos ${esc(listar(site.cidades))}.</p>` : ''}
      <p><a href="${insta}" target="_blank" rel="noopener">Instagram @${site.instagram}</a></p>
    </div>
    <form class="mensagem" id="mensagem" action="https://wa.me/${site.whatsapp}" method="get" data-zap="${site.whatsapp}" novalidate>
      <fieldset>
        <legend>O que você precisa?</legend>
        <label><input type="radio" name="assunto" value="Quero contratar a internet" checked> Contratar</label>
        <label><input type="radio" name="assunto" value="Preciso de suporte"> Suporte</label>
        <label><input type="radio" name="assunto" value="Quero mudar de plano"> Mudar de plano</label>
        <label><input type="radio" name="assunto" value="Tenho uma dúvida sobre a fatura"> Fatura</label>
      </fieldset>
      <label for="nome">Seu nome</label>
      <input id="nome" name="nome" autocomplete="name">
      <label for="local">Cidade, bairro e rua</label>
      <input id="local" name="local" autocomplete="street-address" required aria-describedby="erro-local">
      <p class="erro" id="erro-local" hidden>Escreva onde você mora para a equipe conferir a rede.</p>
      <button class="botao" type="submit">${ZAP}Abrir no WhatsApp</button>
      <p class="nota">A mensagem abre pronta. Você confere e envia.</p>
    </form>
  </div>
</section>
</main>

<footer class="rodape">
  <div class="largura rodape-linha">
    <img src="assets/logo.svg" width="150" height="148" alt="${esc(site.nome)}" loading="lazy">
    <p>${esc(site.nome)}. Internet fibra óptica ${onde}.${site.cnpj ? `<br>CNPJ ${esc(site.cnpj)}` : ''}</p>
    <nav aria-label="Rodapé"><a href="#planos">Planos</a><a href="#promocoes">Promoções</a><a href="#suporte">Suporte</a><a href="${insta}" target="_blank" rel="noopener">Instagram</a></nav>
  </div>
</footer>
<a class="botao zap-fixo" id="zap-fixo" href="${zap('Olá! Vim pelo site da PL Net.')}" hidden>${ZAP}Chamar no WhatsApp</a>
</body>
</html>`;

const base = new URL(`${url}/`).pathname;
const pagina404 = `<!doctype html>
<html lang="pt-BR"><head>${cabeca(`Página não encontrada | ${site.nome}`, 'Esta página não existe.', false)}
<link rel="stylesheet" href="${base}estilo.css"></head>
<body class="perdida"><main class="largura"><img src="${base}assets/logo.svg" width="150" height="148" alt="${esc(site.nome)}">
<h1>Esta página não existe</h1><p>O endereço pode ter mudado. Os planos e o contato estão na página inicial.</p><a class="botao" href="${base}">Ir para o início</a></main></body></html>`;

const dist = new URL('dist/', raiz);
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist);
cpSync(new URL('src/assets', raiz), new URL('assets', dist), { recursive: true });
const gravar = (n, c) => writeFileSync(new URL(n, dist), c);
gravar('index.html', pagina.replace(/^\s*\n/gm, ''));
gravar('404.html', pagina404);
gravar('estilo.css', texto('src/estilo.css'));
gravar('app.js', texto('src/app.js'));
gravar('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${url}/sitemap.xml\n`);
gravar('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${url}/</loc><lastmod>${hoje}</lastmod></url></urlset>\n`);
gravar('site.webmanifest', JSON.stringify({ name: site.nome, short_name: site.nome_curto, lang: 'pt-BR', start_url: './', display: 'browser', background_color: '#ffffff', theme_color: '#ffffff', icons: [192, 512].map((t) => ({ src: `assets/icone-${t}.png`, sizes: `${t}x${t}`, type: 'image/png' })) }));
gravar('.nojekyll', '');
if (dominio) gravar('CNAME', `${dominio}\n`);

for (const p of posts) if (!existsSync(new URL(`src/assets/instagram/${p.imagem}`, raiz))) throw new Error(`Falta a imagem src/assets/instagram/${p.imagem}`);
console.log(`Site gerado em dist/ para ${url}${dominio ? '' : ' (fora do Google até preencher "dominio")'}`);

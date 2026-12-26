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
const cidade = site.cidades[0];
const onde = `em ${listar(site.cidades)}`;
const ondeCompleto = `${onde}${site.zona_rural ? ', na cidade e na zona rural' : ''}`;
const frasePlanos = `Os planos de fibra óptica são ${listar(planos.map((p) => `${p.mega} Mega por R$ ${reais(p.preco)} ao mês`))}.`;

const duvidas = json('duvidas').map((d) => ({
  pergunta: d.pergunta,
  resposta: d.resposta.replace('{whatsapp}', site.whatsapp_visivel).replace('{planos}', frasePlanos),
}));

const hoje = new Date().toISOString().slice(0, 10);
const fimDe = (p) => p.sai_do_ar || p.valida_ate || '';
const promosNoAr = promocoes.filter((p) => !fimDe(p) || fimDe(p) >= hoje);

const icone = (n) => texto(`src/icones/${n}.svg`).replace(/<!--.*?-->|<title>.*?<\/title>/gs, '').replace(/<svg[^>]*?(viewBox="[^"]+")[^>]*>/s, (_, v) => `<svg class="icone${['whatsapp', 'instagram'].includes(n) ? ' cheio' : ''}" ${v} aria-hidden="true" focusable="false">`).replace(/\s*\n\s*/g, '');
const ZAP = icone('whatsapp');
const IG = icone('instagram');

const foto = (nome, alt, sizes, extra = 'loading="lazy"') => `<picture>
<source type="image/avif" srcset="assets/fotos/${nome}-640.avif 640w, assets/fotos/${nome}-1280.avif 1280w" sizes="${sizes}">
<img src="assets/fotos/${nome}-1280.webp" srcset="assets/fotos/${nome}-640.webp 640w, assets/fotos/${nome}-1280.webp 1280w" sizes="${sizes}" width="1280" height="853" alt="${esc(alt)}" decoding="async" ${extra}></picture>`;

const FILME_GB = 5;
const tempo = (seg) => `${Math.floor(seg / 60) ? `${Math.floor(seg / 60)} min ` : ''}${seg % 60 ? `${seg % 60} s` : ''}`.trim();
const pedir = (mega) => zap(`Olá! Quero contratar o plano de ${mega} Mega da PL Net.`);

// Órbita do logo em volta da pessoa: metade atrás, metade na frente
const orbita = (parte) => `<svg class="orbita orbita-${parte}" viewBox="0 0 800 800" aria-hidden="true"><g transform="rotate(-24 400 430)">
<path class="aro" pathLength="100" d="${parte === 'tras' ? 'M14 430A386 188 0 0 1 786 430' : 'M786 430A386 188 0 0 1 14 430'}"/>
<path class="luz" pathLength="100" d="${parte === 'tras' ? 'M14 430A386 188 0 0 1 786 430' : 'M786 430A386 188 0 0 1 14 430'}"/></g>${parte === 'frente' ? `
<g class="pixels">${[[14, 560, 'c'], [-34, 608, 'b'], [14, 656, 'a'], [-34, 704, 'a'], [62, 608, 'b'], [62, 704, 'b']].map(([x, y, c], i) => `<rect class="${c}" x="${x}" y="${y}" width="49" height="49" style="--i:${i}"/>`).join('')}</g>` : ''}</svg>`;

const planoInicial = planos[Math.floor(planos.length / 2)];
const htmlEscolha = planos.map((p) => `<label><input type="radio" name="mega" value="${p.mega}" data-preco="${reais(p.preco)}" data-link="${pedir(p.mega)}"${p === planoInicial ? ' checked' : ''}><span>${p.mega}<span class="so-leitor"> Mega</span></span></label>`).join('');

const atalhos = [
  ['router', 'Contratar internet', 'Quero contratar a internet da PL Net.'],
  ['map-pin', 'Consultar endereço', 'Quero saber se a PL Net atende o meu endereço.'],
  ['headset', 'Suporte técnico', 'Sou cliente da PL Net e preciso de suporte.'],
  ['receipt-text', '2ª via da fatura', 'Sou cliente da PL Net e preciso da 2ª via da fatura.'],
].map(([i, t, m]) => `<li><a href="${zap(`Olá! ${m}`)}">${icone(i)}<span>${t}</span></a></li>`).join('');

const htmlPlanos = planos.map((p, i) => {
  const seg = Math.round((FILME_GB * 8000) / p.mega);
  return `
<li class="plano surge" style="--i:${i}">
  <h3><strong>${p.mega}</strong> Mega</h3>
  <p class="preco"><span>R$</span> ${reais(p.preco)} <span>por mês</span></p>
  <ul class="usos">${p.usos.map(([ic, t]) => `<li>${icone(ic)}${esc(t)}</li>`).join('')}</ul>
  <div class="corrida" data-seg="${seg}">
    <p><span>Filme de ${FILME_GB} GB</span> <strong>${tempo(seg)}</strong></p>
    <div class="trilho"><span></span></div>
  </div>
  <a class="botao" href="${pedir(p.mega)}">${ZAP}Pedir ${p.mega} Mega</a>
</li>`;
}).join('');

const htmlPromos = promosNoAr.map((p, i) => {
  const [int, cent] = reais(p.preco).split(',');
  return `
<li class="promo surge" data-fim="${fimDe(p)}" style="--i:${i}">
  ${p.imagem ? `<img src="assets/${esc(p.imagem)}" alt="" loading="lazy">` : `<svg class="promo-pixels" viewBox="0 0 6 5" aria-hidden="true" shape-rendering="crispEdges">${[[5, 0], [4, 0], [5, 1], [3, 1], [5, 2], [4, 2], [5, 3], [2, 0]].map(([x, y], k) => `<rect x="${x}" y="${y}" width="1.01" height="1.01" style="--i:${k}"/>`).join('')}</svg>`}
  <h3>${esc(p.titulo)}</h3>
  <p>${esc(p.texto)}</p>
  <p class="cifra"><span class="rs">R$</span>${int}<span class="cent">,${cent}<small>${esc(p.periodo)}</small></span></p>
  ${p.valida_ate ? `<p class="validade">Vale até ${dataLonga(p.valida_ate)}.</p>` : ''}
  <a class="botao" href="${zap(`Olá! Vi no site a promoção "${p.titulo}" e quero participar.`)}">${ZAP}Quero esta promoção</a>
</li>`;
}).join('');

const htmlVantagens = json('vantagens').map((v, i) => {
  const preencher = (s) => esc(s.replace('{horario}', site.horario).replace('{velocidades}', velocidades).trim());
  return `<li class="surge" style="--i:${i % 3}"><span class="selo">${icone(v.icone)}</span><h3>${preencher(v.titulo)}</h3><p>${preencher(v.texto)}</p></li>`;
}).join('');

const htmlPosts = posts.slice(0, 6).map((p) => `
<li><a href="${esc(p.link)}" target="_blank" rel="noopener">
  <img src="assets/instagram/${esc(p.imagem)}" width="640" height="640" alt="" loading="lazy" decoding="async">
  <span class="post-titulo">${esc(p.titulo)}</span>
  <time datetime="${p.data}">${dataLonga(p.data)}</time>
</a></li>`).join('');

// Paisagem: casas de platibanda na cidade, poste a poste até o sítio
function paisagem() {
  const chao = 500;
  const janela = (x, y, w = 26, h = 34) => `<rect class="janela" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
  const casa = (x, w, h, cor, alto = 1) => {
    const y = chao - h, d = w / 6;
    return `<path fill="${cor}" d="M${x} ${chao}V${y}h${d}v${-14 * alto}h${d}v${-14 * alto}h${2 * d}v${14 * alto}h${d}v${14 * alto}h${d}V${chao}z"/><rect fill="#15131a" x="${x + w / 2 - 15}" y="${chao - 58}" width="30" height="58"/>${janela(x + 14, y + 28)}${janela(x + w - 40, y + 28)}`;
  };
  const cacto = (x, k = 1) => `<g transform="translate(${x} ${chao}) scale(${k})" fill="none" stroke="#0b7a53" stroke-width="16" stroke-linecap="round"><path d="M0 0V-120M0 -50h-30v-42M0 -36h30v-56"/></g>`;
  const carnauba = (x, h) => `<path d="M${x} ${chao}V${chao - h}" stroke="#7a4a21" stroke-width="10"/><g stroke="#0b7a53" stroke-width="9" stroke-linecap="round" fill="none">${[-80, -45, -10, 25, 60, 95, -115].map((a) => `<path d="M${x} ${chao - h}l${(Math.sin((a * Math.PI) / 180) * 52).toFixed(1)} ${(-Math.cos((a * Math.PI) / 180) * 52).toFixed(1)}"/>`).join('')}</g>`;
  const xs = [70, 330, 590, 850, 1110, 1370, 1630], topo = 268;
  const postes = xs.map((x) => `<path d="M${x} ${chao}V${topo - 14}M${x - 26} ${topo}h52" stroke="#5b5563" stroke-width="9" stroke-linecap="round"/>`).join('');
  const fio = `M${xs[0]} ${topo}${xs.slice(1).map((x, i) => `Q${(x + xs[i]) / 2} ${topo + 52} ${x} ${topo}`).join('')}Q1730 330 1782 372`;
  return `<svg class="paisagem" viewBox="0 0 2000 620" role="img" aria-label="Ilustração: a fibra sai das casas da cidade e chega a uma casa de sítio">
<rect width="2000" height="620" fill="#c9ecf9"/><circle cx="1500" cy="130" r="62" fill="#f2da00"/>
<path fill="#8fd3ec" d="M0 500V380l240-70 210 60 260-120 240 110 230-150 250 130 270-120 300 130v150z"/>
<path fill="#4db7dd" d="M700 500l210-90 220 40 260-110 240 80 370-60v140z"/>
<rect y="${chao}" width="2000" height="120" fill="#f5c451"/><path fill="#dfa52f" d="M0 548h2000v28H0z"/>
<g><path fill="#fff" d="M392 500V300l52-62 52 62v200z"/><path d="M444 238v-46M428 208h32" stroke="#15131a" stroke-width="7"/><rect fill="#15131a" x="428" y="430" width="32" height="70"/><circle class="janela" cx="444" cy="336" r="17"/></g>
${casa(110, 150, 150, '#f5008b')}${casa(262, 120, 118, '#fff')}${casa(506, 140, 160, '#0097d1')}${casa(650, 126, 122, '#ff2d35')}${casa(792, 130, 136, '#fff')}
${cacto(1010)}${carnauba(1200, 190)}${carnauba(1262, 140)}${cacto(1330, .7)}
${postes}
<g stroke="#5b5563" stroke-width="7"><path d="M1470 500l26-190 26 190M1480 430h32M1487 378h18" fill="none"/></g>
<g class="catavento" fill="#fff" stroke="#5b5563" stroke-width="3">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path transform="rotate(${a} 1496 304)" d="M1496 304l-9-46h18z"/>`).join('')}</g>
<g class="sitio"><path fill="#fff" d="M1740 500V392h210v108z"/><path fill="#c4421a" d="M1712 396l62-74h142l62 74z"/><rect fill="#15131a" x="1828" y="430" width="34" height="70"/>${janela(1764, 420, 40, 40)}${janela(1888, 420, 40, 40)}
<g class="ondas" fill="none" stroke="#f5008b" stroke-width="11" stroke-linecap="round"><path d="M1821 290a34 34 0 0 1 48 0"/><path d="M1797 266a68 68 0 0 1 96 0"/><path d="M1773 242a102 102 0 0 1 144 0"/></g></g>
${cacto(1690, .55)}
<path class="fio-base" d="${fio}"/><path class="fio" pathLength="1" d="${fio}"/><path class="fio-luz" pathLength="100" d="${fio}"/>
</svg>`;
}

const titulo = `Internet fibra óptica ${onde} ${site.endereco.uf} | ${site.nome}`;
const descricao = `Internet fibra óptica ${ondeCompleto}, a partir de R$ ${reais(menorPreco)} por mês. Planos de ${velocidades} Mega. Peça pelo WhatsApp ${site.whatsapp_visivel}.`;

const e = site.endereco;
const temEndereco = Boolean(e.rua && e.cidade);
const area = site.cidades.map((c) => ({ '@type': 'City', name: c, containedInPlace: { '@type': 'State', name: 'Ceará' } }));
const dados = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': temEndereco ? 'LocalBusiness' : 'Organization', '@id': `${url}/#empresa`,
      name: site.nome, alternateName: site.nome_curto, url: `${url}/`, logo: `${url}/assets/icone-512.png`, image: `${url}/assets/compartilhar.jpg`,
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
<meta name="theme-color" content="#e0007f">`;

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
<meta property="og:image" content="${url}/assets/compartilhar.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="assets/icone-32.png" sizes="32x32" type="image/png">
<link rel="icon" href="assets/icone.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="assets/icone-180.png">
<link rel="manifest" href="site.webmanifest">
<link rel="preload" href="assets/fontes/red-hat-display.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="estilo.css">
<script type="application/ld+json">${JSON.stringify(dados).replace(/</g, '\\u003c')}</script>
<script src="app.js" defer></script>
</head>
<body>
<a class="pular" href="#conteudo">Pular para o conteúdo</a>
<header class="topo">
  <div class="largura topo-linha">
    <a class="marca" href="#inicio" aria-label="${esc(site.nome)}, início"><img src="assets/logo.svg" width="64" height="63" alt=""></a>
    <nav id="menu" class="menu" aria-label="Principal">
      <a href="#planos">Planos</a>
      <a href="#promocoes">Promoções</a>
      <a href="#cobertura">Cobertura</a>
      <a href="#instagram">Instagram</a>
      <a href="#suporte">Suporte</a>
      <a href="#contato">Contato</a>
    </nav>
    <a class="botao topo-zap" href="${zap('Olá! Vim pelo site da PL Net.')}">${ZAP}${site.whatsapp_visivel}</a>
    <button class="menu-botao" type="button" aria-expanded="false" aria-controls="menu" aria-label="Menu">${icone('menu')}${icone('x')}</button>
  </div>
</header>

<main id="conteudo">
<section class="abertura" id="inicio">
  <canvas id="fibras" aria-hidden="true"></canvas>
  <div class="largura abertura-grade">
    <div class="abertura-texto">
      <h1>Internet fibra óptica ${onde}, da cidade ao sítio</h1>
      <p>Planos a partir de R$&nbsp;${reais(menorPreco)} por mês. Escolha a velocidade e peça pelo WhatsApp.</p>
    </div>
    <div class="palco" id="palco">
      ${orbita('tras')}
      <picture class="pessoa"><source type="image/avif" srcset="assets/fotos/cliente-celular-560.avif 560w, assets/fotos/cliente-celular-1000.avif 1000w" sizes="(min-width: 900px) 40vw, 82vw"><img src="assets/fotos/cliente-celular-1000.webp" srcset="assets/fotos/cliente-celular-560.webp 560w, assets/fotos/cliente-celular-1000.webp 1000w" sizes="(min-width: 900px) 40vw, 82vw" width="1000" height="1160" alt="Mulher de óculos e camiseta verde, animada, usando o celular" fetchpriority="high"></picture>
      ${orbita('frente')}
    </div>
    <form class="oferta" id="oferta">
      <fieldset><legend>Escolha a velocidade</legend><div class="escolha">${htmlEscolha}</div></fieldset>
      <div class="oferta-valor" aria-live="polite">
        <p class="oferta-mega"><span id="of-mega">${planoInicial.mega}</span> <small>Mega</small></p>
        <p class="oferta-preco"><small>R$</small> <span id="of-preco">${reais(planoInicial.preco)}</span><small>/mês</small></p>
      </div>
      <a class="botao botao-amarelo" id="of-link" href="${pedir(planoInicial.mega)}">${ZAP}Contratar pelo WhatsApp</a>
    </form>
  </div>
</section>

<nav class="atalhos largura" aria-label="Atendimento rápido"><ul>${atalhos}</ul></nav>

<section class="planos" id="planos">
  <div class="largura">
    <div class="cabeca">
      <h2>Escolha o plano da sua casa</h2>
      <p>Compare o tempo para baixar um filme em cada velocidade.</p>
      <button class="botao botao-claro" type="button" id="correr" hidden>${icone('download')}Repetir comparação</button>
    </div>
    <ul class="planos-lista">${htmlPlanos}</ul>
    <p class="nota">Tempos calculados na velocidade máxima do plano. No Wi-Fi, eles variam com a distância e o aparelho.</p>
  </div>
</section>

<section class="promocoes" id="promocoes">
  <div class="largura">
    <div class="cabeca"><h2>Promoções</h2></div>
    <ul class="promo-lista">${htmlPromos}</ul>
    <p class="sem-promo" id="sem-promo"${promosNoAr.length ? ' hidden' : ''}>Nenhuma promoção no ar agora. Os planos continuam a partir de R$ ${reais(menorPreco)} por mês.</p>
  </div>
</section>

<section class="vantagens" id="vantagens">
  <div class="largura">
    <h2>Por que escolher a ${esc(site.nome_curto)}?</h2>
    <ul class="vantagens-lista">${htmlVantagens}</ul>
  </div>
</section>

<section class="cobertura" id="cobertura">
  <div class="largura cobertura-cabeca">
    <h2>Da rua principal ao sítio</h2>
    <div>
      <p>A PL Net leva fibra óptica a ${esc(listar(site.cidades))}${site.zona_rural ? ' e à zona rural do município' : ''}. Mande a sua localização e a equipe confirma se a rede chega até você.</p>
      <a class="botao" href="${zap('Olá! Quero saber se a PL Net atende o meu endereço. Vou mandar a localização.')}">${icone('map-pin')}Enviar minha localização</a>
    </div>
  </div>
  <div class="cena" id="cena">${paisagem()}</div>
</section>

<section class="contratar" id="contratar">
  <div class="largura contratar-grade">
    <div class="contratar-foto">${foto('tecnico', 'Técnico de capacete e luvas trabalhando em uma caixa de ligação na parede', '(min-width: 900px) 46vw, 100vw')}</div>
    <div>
      <h2>Três passos até a internet ligada</h2>
      <ol class="passos">
        <li class="surge" style="--i:0"><h3>Mande seu endereço</h3><p>Pode ser a localização do WhatsApp ou o nome da rua com um ponto de referência.</p></li>
        <li class="surge" style="--i:1"><h3>Receba a resposta</h3><p>A equipe confere se a rede chega até a sua casa e tira dúvidas sobre os planos.</p></li>
        <li class="surge" style="--i:2"><h3>Combine a instalação</h3><p>Escolha o plano e acerte a visita pela própria conversa. A instalação é feita em até 48 horas.</p></li>
      </ol>
    </div>
  </div>
</section>

<section class="instagram" id="instagram">
  <div class="largura">
    <div class="perfil">
      <span class="avatar"><img src="assets/icone-192.png" width="96" height="96" alt="" loading="lazy"></span>
      <div><h2>Posts recentes</h2><p>@${site.instagram}</p></div>
      <a class="botao" href="${insta}" target="_blank" rel="noopener">${IG}Seguir no Instagram</a>
      <div class="setas" hidden><button type="button" data-dir="-1" aria-label="Posts anteriores">${icone('chevron-left')}</button><button type="button" data-dir="1" aria-label="Próximos posts">${icone('chevron-right')}</button></div>
    </div>
  </div>
  <ul class="posts" id="posts" tabindex="0" aria-label="Posts do Instagram">${htmlPosts}</ul>
</section>

<section class="suporte" id="suporte">
  <div class="largura suporte-grade">
    <div class="ajuda">
      <h2>A internet parou?</h2>
      <ol class="passos">
        <li><h3>Olhe as luzes do aparelho</h3><p>Se a luz marcada como LOS estiver vermelha, o problema está na fibra. Chame o suporte direto.</p></li>
        <li><h3>Desligue da tomada por 30 segundos</h3><p>Ligue de novo e espere uns dois minutos até as luzes firmarem.</p></li>
        <li><h3>Teste perto do roteador</h3><p>Se funcionar de perto e falhar longe, o que está fraco é o sinal do Wi-Fi.</p></li>
      </ol>
      <a class="botao" href="${zap('Olá! Sou cliente da PL Net e preciso de suporte. Já reiniciei o aparelho.')}">${ZAP}Chamar o suporte</a>
      ${site.horario ? `<p class="horario">Atendimento ${esc(site.horario)}.</p>` : ''}
    </div>
    <div class="duvidas">
      <h2>Dúvidas frequentes</h2>
      ${duvidas.map((d) => `<details name="duvida"><summary>${esc(d.pergunta)}</summary><p>${esc(d.resposta)}</p></details>`).join('\n      ')}
    </div>
  </div>
</section>

<section class="contato" id="contato">
  <div class="largura contato-grade">
    <div>
      <h2>Fale com a PL Net</h2>
      <a class="numero" href="${zap('Olá! Vim pelo site da PL Net.')}">${site.whatsapp_visivel}</a>
      <p>Vendas e suporte pelo WhatsApp.${site.horario ? ` Suporte ${esc(site.horario)}.` : ''}</p>
      <address>${temEndereco ? `${esc(e.rua)}, ` : ''}${esc(e.cidade)}, ${esc(e.uf)}</address>
      <p><a href="${insta}" target="_blank" rel="noopener">Instagram @${site.instagram}</a></p>
    </div>
    <form class="mensagem" id="mensagem" action="https://wa.me/${site.whatsapp}" method="get" data-zap="${site.whatsapp}" novalidate>
      <fieldset>
        <legend>O que você precisa?</legend>
        <label><input type="radio" name="assunto" value="Quero contratar a internet" checked><span>Contratar</span></label>
        <label><input type="radio" name="assunto" value="Preciso de suporte"><span>Suporte</span></label>
        <label><input type="radio" name="assunto" value="Quero mudar de plano"><span>Mudar de plano</span></label>
        <label><input type="radio" name="assunto" value="Tenho uma dúvida sobre a fatura"><span>Fatura</span></label>
      </fieldset>
      <label for="nome">Seu nome</label>
      <input id="nome" name="nome" autocomplete="name">
      <label for="local">Rua, bairro ou sítio</label>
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
    <img src="assets/logo.svg" width="120" height="119" alt="${esc(site.nome)}" loading="lazy">
    <p>${esc(site.nome)}. Internet fibra óptica ${ondeCompleto}.${site.cnpj ? `<br>CNPJ ${esc(site.cnpj)}` : ''}</p>
    <nav aria-label="Rodapé"><a href="#planos">Planos</a><a href="#promocoes">Promoções</a><a href="#cobertura">Cobertura</a><a href="#suporte">Suporte</a><a href="${insta}" target="_blank" rel="noopener">Instagram</a></nav>
  </div>
</footer>
<a class="zap-fixo" id="zap-fixo" href="${zap('Olá! Vim pelo site da PL Net.')}" aria-label="Chamar a PL Net no WhatsApp" hidden>${ZAP}</a>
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

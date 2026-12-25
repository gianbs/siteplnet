const raiz = document.documentElement;
raiz.classList.add('com-js');
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
const aoVer = (alvos, fn, op) => { const o = new IntersectionObserver((l) => l.forEach((i) => fn(i, o)), op); alvos.forEach((a) => a && o.observe(a)); };

// Menu
const menu = $('#menu'), botaoMenu = $('.menu-botao');
const abrirMenu = (sim) => { menu.classList.toggle('aberto', sim); botaoMenu.setAttribute('aria-expanded', sim); };
botaoMenu.addEventListener('click', () => abrirMenu(!menu.classList.contains('aberto')));
menu.addEventListener('click', (e) => e.target.closest('a') && abrirMenu(false));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('aberto')) { abrirMenu(false); botaoMenu.focus(); } });
document.addEventListener('click', (e) => { if (!e.target.closest('.topo')) abrirMenu(false); });
const links = new Map([...menu.children].map((a) => [a.hash.slice(1), a]));
aoVer([...links.keys()].map((id) => document.getElementById(id)), (i) => links.get(i.target.id).classList.toggle('atual', i.isIntersecting), { rootMargin: '-45% 0px -50%' });

// Entrada dos blocos
aoVer($$('.surge'), (i, o) => { if (i.isIntersecting) { i.target.classList.add('visto'); o.unobserve(i.target); } }, { rootMargin: '0px 0px -10%' });

// Fibras de luz na abertura
const tela = $('#fibras'), ctx = tela.getContext('2d');
const CORES = ['#fff', '#f2da00', '#5fd0f7'];
let L, A, fios = [], quadro = 0, ponteiro = null, naTela = true;
function preparar() {
  const r = tela.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
  L = r.width; A = r.height; tela.width = L * d; tela.height = A * d; ctx.setTransform(d, 0, 0, d, 0, 0);
  const n = L < 700 ? 18 : 30;
  fios = Array.from({ length: n }, (_, i) => {
    const f = i / (n - 1), y0 = A * (.97 - f * .1), y1 = A * (L < 900 ? .34 + f * .62 : -.12 + f * 1.05);
    const pts = Array.from({ length: 61 }, (_, k) => {
      const t = k / 60, u = 1 - t;
      return [u ** 3 * -30 + 3 * u * u * t * L * .42 + 3 * u * t * t * L * .5 + t ** 3 * (L + 30), u ** 3 * y0 + 3 * u * u * t * (y0 - A * .02) + 3 * u * t * t * y1 + t ** 3 * y1];
    });
    return { pts, vel: .1 + (i * 37 % 11) / 70, fase: (i * 61 % 100) / 100, cor: CORES[i % 3], larg: i % 4 ? 2.5 : 4 };
  });
}
function desenhar(ms) {
  ctx.clearRect(0, 0, L, A);
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const f of fios) {
    const p = f.pts.map(([x, y]) => {
      let dy = Math.sin(x / 190 + ms / 1700 + f.fase * 6) * 5;
      if (ponteiro) { const dx = x - ponteiro.x, d = y - ponteiro.y; dy += Math.sign(d || 1) * 46 * Math.exp(-(dx * dx + d * d) / 15000); }
      return [x, y + dy];
    });
    ctx.strokeStyle = '#b90069'; ctx.lineWidth = 1.5;
    ctx.beginPath(); p.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    const t = ((ms / 1000) * f.vel + f.fase) % 1.25 * 60, a = Math.max(0, Math.floor(t - 5)), b = Math.min(60, Math.floor(t));
    if (b > a) {
      const fr = t - Math.floor(t), entre = (k) => { const q = p[Math.min(60, k + 1)]; return [p[k][0] + (q[0] - p[k][0]) * fr, p[k][1] + (q[1] - p[k][1]) * fr]; };
      ctx.strokeStyle = f.cor; ctx.lineWidth = f.larg;
      ctx.beginPath(); for (let k = a; k <= b; k++) { const [x, y] = entre(k); k === a ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke();
    }
  }
}
const ciclo = (ms) => { desenhar(ms); quadro = naTela && !document.hidden ? requestAnimationFrame(ciclo) : 0; };
const ligar = () => { if (!quadro && !calmo) quadro = requestAnimationFrame(ciclo); };
new ResizeObserver(() => { preparar(); desenhar(performance.now()); }).observe(tela);
aoVer([tela], (i) => { naTela = i.isIntersecting; if (naTela) ligar(); });
document.addEventListener('visibilitychange', () => !document.hidden && naTela && ligar());
if (mouse && !calmo) {
  const abertura = $('.abertura'), palco = $('#palco');
  abertura.addEventListener('pointermove', (e) => {
    const r = tela.getBoundingClientRect();
    ponteiro = { x: e.clientX - r.left, y: e.clientY - r.top };
    palco.style.setProperty('--px', (ponteiro.x / r.width * 2 - 1).toFixed(3));
    palco.style.setProperty('--py', (ponteiro.y / r.height * 2 - 1).toFixed(3));
  });
  abertura.addEventListener('pointerleave', () => { ponteiro = null; });
  for (const p of $$('.plano')) {
    p.addEventListener('pointermove', (e) => {
      const r = p.getBoundingClientRect();
      p.classList.add('inclina');
      p.style.setProperty('--rx', ((e.clientX - r.left) / r.width * 2 - 1).toFixed(3));
      p.style.setProperty('--ry', ((e.clientY - r.top) / r.height * 2 - 1).toFixed(3));
    });
    p.addEventListener('pointerleave', () => { p.style.setProperty('--rx', 0); p.style.setProperty('--ry', 0); });
  }
}

// Oferta da abertura: troca velocidade, preço e link
const ofMega = $('#of-mega'), ofPreco = $('#of-preco');
const numero = (t) => +t.replace('.', '').replace(',', '.');
let contagem = 0;
function trocar(input) {
  $('#of-link').href = input.dataset.link;
  const m0 = +ofMega.textContent, p0 = numero(ofPreco.textContent), m1 = +input.value, p1 = numero(input.dataset.preco), t0 = performance.now();
  cancelAnimationFrame(contagem);
  const passo = (t) => {
    const f = calmo ? 1 : limitar((t - t0) / 450, 0, 1), g = 1 - (1 - f) ** 3;
    ofMega.textContent = Math.round(m0 + (m1 - m0) * g);
    ofPreco.textContent = f === 1 ? input.dataset.preco : (p0 + (p1 - p0) * g).toFixed(2).replace('.', ',');
    if (f < 1) contagem = requestAnimationFrame(passo);
  };
  passo(t0);
}
$('.escolha').addEventListener('change', (e) => trocar(e.target));
const marcado = $('.escolha :checked');
if (marcado && marcado.value !== ofMega.textContent) trocar(marcado);

// Corrida de download: mesma proporção dos tempos reais, 40 vezes mais rápida
const corridas = $$('.corrida'), botaoCorrer = $('#correr');
function correr() {
  corridas.forEach((c) => {
    const barra = c.querySelector('.trilho span');
    c.classList.remove('pronto');
    barra.getAnimations().forEach((a) => a.cancel());
    barra.animate([{ width: '0%' }, { width: '100%' }], { duration: c.dataset.seg * 25, easing: 'linear' }).finished.then(() => c.classList.add('pronto'), () => {});
  });
}
if (!calmo) {
  botaoCorrer.hidden = false;
  botaoCorrer.addEventListener('click', correr);
  aoVer([$('.planos-lista')], (i, o) => { if (i.isIntersecting) { correr(); o.disconnect(); } }, { rootMargin: '0px 0px -45%' });
} else corridas.forEach((c) => c.classList.add('pronto'));

// Cobertura: a fibra avança com a rolagem e liga a casa do sítio
const cena = $('#cena'), desenho = $('.paisagem');
function avancar() {
  const r = cena.getBoundingClientRect(), v = innerHeight;
  if (r.bottom < 0 || r.top > v) return;
  const f = calmo ? 1 : limitar((v * .92 - r.top) / (v * .92 - Math.max(v * .12, v - r.height - v * .1)), 0, 1);
  desenho.style.setProperty('--resta', 1 - f);
  desenho.style.transform = `translateX(${-(desenho.getBoundingClientRect().width - r.width) * limitar((f - .1) / .85, 0, 1)}px)`;
  cena.classList.toggle('ligada', f > .97);
}
let pedido = 0;
const agendar = () => { pedido ||= requestAnimationFrame(() => { pedido = 0; avancar(); }); };
addEventListener('scroll', agendar, { passive: true });
addEventListener('resize', agendar);
avancar();

// Promoção vencida sai do ar sozinha
const agora = new Date();
const hoje = new Date(agora - agora.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
for (const p of $$('.promo')) if (p.dataset.fim && p.dataset.fim < hoje) p.remove();
$('#sem-promo').hidden = $$('.promo').length > 0;

// Setas do Instagram
const posts = $('#posts'), setas = $('.setas');
setas.hidden = false;
setas.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b) posts.scrollBy({ left: b.dataset.dir * (posts.firstElementChild.offsetWidth + 20) * 2, behavior: calmo ? 'auto' : 'smooth' });
});

// Formulário: monta a mensagem e abre o WhatsApp
const form = $('#mensagem'), local = $('#local'), erro = $('#erro-local');
const validar = () => { const ok = local.value.trim() !== ''; erro.hidden = ok; local.setAttribute('aria-invalid', !ok); return ok; };
local.addEventListener('input', () => !erro.hidden && validar());
form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!validar()) return local.focus();
  const nome = $('#nome').value.trim(), assunto = form.querySelector('[name=assunto]:checked').value;
  location.href = `https://wa.me/${form.dataset.zap}?text=${encodeURIComponent(`Olá!${nome ? ` Meu nome é ${nome}.` : ''} ${assunto}.\nEndereço: ${local.value.trim()}`)}`;
});

// Botão fixo: some enquanto a oferta da abertura ou o contato estão na tela
const visiveis = new Set();
aoVer([$('#oferta'), $('#contato')], (i) => { visiveis[i.isIntersecting ? 'add' : 'delete'](i.target); $('#zap-fixo').hidden = visiveis.size > 0; });

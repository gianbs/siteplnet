document.documentElement.classList.add('com-js');
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

// Menu no celular
const menu = $('#menu'), botaoMenu = $('.menu-botao');
const abrirMenu = (sim) => {
  menu.classList.toggle('aberto', sim);
  botaoMenu.setAttribute('aria-expanded', sim);
  botaoMenu.textContent = sim ? 'Fechar' : 'Menu';
};
botaoMenu.addEventListener('click', () => abrirMenu(!menu.classList.contains('aberto')));
menu.addEventListener('click', (e) => e.target.closest('a') && abrirMenu(false));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menu.classList.contains('aberto')) { abrirMenu(false); botaoMenu.focus(); }
});

// Medidor: soma os aparelhos, pinta os quadrados e indica o plano com folga
const planos = $$('.plano');
const MAXIMO = 10, QUADRADO = 25, FOLGA = 2.5;
function medir() {
  const uso = $$('.aparelho').reduce((t, a) => t + a.dataset.mega * a.querySelector('output').value, 0);
  const alvo = planos.find((p) => p.dataset.mega >= uso * FOLGA) || planos.at(-1);
  const cheio = alvo.dataset.mega < uso * FOLGA;
  for (const p of planos) {
    p.classList.toggle('sim', uso > 0 && p === alvo);
    p.querySelectorAll('.parede span').forEach((q, i) => q.classList.toggle('usado', i < Math.ceil(uso / QUADRADO)));
  }
  $('#resultado').textContent = !uso ? 'Some pelo menos um aparelho para ver o plano indicado.'
    : cheio ? `Sua casa usa perto de ${uso} Mega. O plano de ${alvo.dataset.mega} é o maior; converse com a equipe sobre o seu caso.`
    : `Sua casa usa perto de ${uso} Mega. O plano de ${alvo.dataset.mega} atende com folga.`;
}
for (const a of $$('.aparelho')) {
  const [menos, mais] = a.querySelectorAll('button'), n = a.querySelector('output');
  const travar = () => { menos.disabled = +n.value <= 0; mais.disabled = +n.value >= MAXIMO; };
  a.addEventListener('click', (e) => {
    const passo = e.target.dataset.passo;
    if (!passo) return;
    n.value = Math.min(MAXIMO, Math.max(0, +n.value + +passo));
    travar(); medir();
  });
  travar();
}
medir();

// Promoção vencida sai do ar sozinha
const agora = new Date();
const hoje = new Date(agora - agora.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
for (const p of $$('.promo')) if (p.dataset.fim && p.dataset.fim < hoje) p.remove();
$('#sem-promo').hidden = $$('.promo').length > 0;

// Formulário: monta a mensagem e abre o WhatsApp
const form = $('#mensagem'), local = $('#local'), erro = $('#erro-local');
const validar = () => {
  const ok = local.value.trim() !== '';
  erro.hidden = ok;
  local.setAttribute('aria-invalid', !ok);
  return ok;
};
local.addEventListener('input', () => !erro.hidden && validar());
form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!validar()) return local.focus();
  const nome = $('#nome').value.trim();
  const assunto = form.querySelector('[name=assunto]:checked').value;
  const msg = `Olá!${nome ? ` Meu nome é ${nome}.` : ''} ${assunto}.\nEndereço: ${local.value.trim()}`;
  location.href = `https://wa.me/${form.dataset.zap}?text=${encodeURIComponent(msg)}`;
});

// Botão fixo do celular: some enquanto a abertura ou o contato estão na tela
const fixo = $('#zap-fixo'), visiveis = new Set();
const olho = new IntersectionObserver((itens) => {
  for (const i of itens) visiveis[i.isIntersecting ? 'add' : 'delete'](i.target);
  fixo.hidden = visiveis.size > 0;
});
[$('#acoes'), $('#contato')].forEach((s) => olho.observe(s));

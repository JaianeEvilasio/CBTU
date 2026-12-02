/* polish.js — carregue DEPOIS do seu <script>, logo antes de </body>.
   Não altera a lógica do protótipo: só ícones, cabeçalho e textos com cara de sistema. */
(function () {
  const TEXTOS = {
    'Metrô em Dia · CCO': 'Centro de Controle Operacional',
    'Modo CCO': 'Aparência',
    'Dados sincronizados': 'Sincronizado',
    'Onde e quando falta trem?': 'Demanda e capacidade por faixa horária',
    'Raio-X da operação · Entradas nas catracas + previsão de eventos': 'Entradas nas catracas, capacidade instalada e eventos programados',
    'Entradas nas catracas × Capacidade': 'Entradas nas catracas × capacidade instalada',
    'Ponto crítico detectado': 'Alerta de lotação',
    'Operação normal': 'Sem alertas',
    'Simulando com evento (Desativar)': 'Evento aplicado · Remover',
    'Aplicar impacto no gráfico': 'Aplicar ao gráfico',
    '+ Cadastrar evento': '+ Novo evento',
    'Simular redistribuição de frota': 'Simular grade horária',
    'Dá para resolver sem comprar metrô?': 'Simulação de grade horária',
    'Cenário otimizado': 'Cenário proposto',
    'Redistribuir frota →': 'Redistribuição',
    'Simular intervalo entre trens': 'Intervalo entre trens (min)',
    'Enviar nova grade de horários ao CCO': 'Enviar grade ao CCO',
    'A frota e a via vão aguentar essa grade?': 'Manutenção preventiva',
    '+ Nova manutenção': '+ Nova ordem',
    'Placar operacional consolidado · Atualizado pelas ações do turno': 'Indicadores consolidados do turno',
    'Registre ocorrências individuais — o sistema agrupa repetições e identifica padrões sozinho': 'Registro de ocorrências e padrões de recorrência',
    'Priorizar manutenção preventiva': 'Abrir fila de manutenção',
    'Ver Raio-X da operação': 'Ver demanda por horário'
  };
  const ICONES = {
    metas: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    demanda: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    falhas: '<path d="M12 3 2 20h20L12 3zM12 10v4M12 17h.01"/>',
    manutencao: '<path d="M14.7 6.3a4 4 0 0 0-5 5L3 18l3 3 6.7-6.7a4 4 0 0 0 5-5l-2.5 2.5-2.2-.5-.5-2.2 2.2-2.8z"/>'
  };
  const NOMES = { demanda: 'Demanda', metas: 'Metas', falhas: 'Falhas', manutencao: 'Manutenção' };

  function trocarTextos(raiz) {
    const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      const t = n.nodeValue.trim();
      if (TEXTOS[t]) n.nodeValue = n.nodeValue.replace(t, TEXTOS[t]);
    }
  }

  function montarCabecalho() {
    document.querySelectorAll('.nav-item').forEach(b => {
      if (b.querySelector('.ico')) return;
      b.insertAdjacentHTML('afterbegin',
        '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
        ICONES[b.dataset.nav] + '</svg>');
    });
    const top = document.querySelector('.topbar');
    if (top && !top.querySelector('.topbar-right')) {
      const dir = document.createElement('div');
      dir.className = 'topbar-right';
      dir.innerHTML = '<span class="clock" id="relogio"></span>' +
        '<div class="user-chip"><div class="avatar">OP</div><div><b>Operador CCO</b>Turno da manhã</div></div>';
      dir.prepend(top.querySelector('.sync-status'));
      top.appendChild(dir);
      const tick = () => {
        document.getElementById('relogio').textContent =
          new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
      };
      tick(); setInterval(tick, 30000);
    }
    const cab = document.querySelector('.screen-header');
    if (cab && !(cab.previousElementSibling && cab.previousElementSibling.classList.contains('crumbs'))) {
      const c = document.createElement('div');
      c.className = 'crumbs';
      c.textContent = 'CCO  ›  ' + NOMES[state.activeTab];
      cab.before(c);
    }
  }

  const original = window.render;
  window.render = function () {
    original.apply(this, arguments);
    trocarTextos(document.body);
    montarCabecalho();
  };
  window.render();
})();
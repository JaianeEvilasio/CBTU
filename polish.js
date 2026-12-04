/* polish.js — carregue DEPOIS do seu <script>, logo antes de </body>.
   Não altera a lógica original: login, dados por linha, alertas de evento, textos e ajustes de tela. */
(function () {
  const val = id => document.getElementById(id).value;
  const hh = x => String(Math.floor(x)).padStart(2, '0') + ':' + String(Math.round((x % 1) * 60)).padStart(2, '0');
  const hora = s => { const m = /^(\d{1,2}):?(\d{2})$/.exec(s.trim()); if (!m || +m[1] > 23 || +m[2] > 59) return null; return +m[1] + +m[2] / 60; };

  /* ---------- 1. Eventos com horário livre ---------- */
  const iEv = eventosOperacionais.findIndex(e => e.id === 'ev-recife-antigo');
  if (iEv > -1) eventosOperacionais.splice(iEv, 1);          // Sul: só demanda alta
  eventosOperacionais.forEach(e => {
    const m = /(\d+)h-(\d+)h/.exec(e.faixa);
    if (m) { e.ini = +m[1]; e.fim = +m[2]; }
    e.faixa = hh(e.ini) + '–' + hh(e.fim);
  });
  const baseCentro = { '06h-07h': 4200, '07h-08h': 5400, '08h-09h': 4900, '09h-10h': 3800, '12h-13h': 3600, '17h-18h': 5200, '18h-19h': 4800 };
  lineConfigs.centro.horas.forEach(h => { h.entradas = baseCentro[h.faixa]; }); // Centro: só o evento

  // O evento pode cobrir qualquer intervalo; o público é distribuído pelas faixas que ele atravessa.
  window.getComputedHours = function () {
    const cfg = lineConfigs[state.linha];
    const evs = eventosOperacionais.filter(e => e.linha === state.linha && e.ativo);
    return cfg.horas.map(h => {
      const [a, b] = h.faixa.match(/\d+/g).map(Number);
      const trensHoraEfetivo = state.gradeFaixas[h.faixa] ?? h.trensHora;
      const publicoEvento = Math.round(evs.reduce((s, e) => s + e.publicoExtra * Math.max(0, Math.min(b, e.fim) - Math.max(a, e.ini)) / (e.fim - e.ini), 0));
      const entradasTotais = h.entradas + publicoEvento;
      const capacidade = trensHoraEfetivo * cfg.capacidadePorTrem;
      return { ...h, publicoEvento, entradasTotais, capacidade, trensHoraEfetivo, lotacao: Math.round(entradasTotais / capacidade * 100) };
    });
  };

  // Evento é um alerta: "ciente" registra a leitura e não desliga o evento.
  window.toggleEvento = function (id) {
    const ev = eventosOperacionais.find(e => e.id === id);
    if (!ev || ev.visto) return;
    const d = new Date();
    ev.visto = true; ev.vistoHora = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    showToast('Alerta “' + ev.titulo + '” registrado como ciente às ' + ev.vistoHora + '.');
    render();
  };

  /* ---------- 2. Dados por linha (Falhas, Manutenção, Desempenho) ---------- */
  const ctx = {
    sul: { oc: ocorrenciasBrutas.slice(), fila: priorityQueue.slice(), os: state.osAgendadas, sel: state.selectedPriorityId, kpis: state.kpis, grade: [state.gradeEnviada, state.gradeEnviadaHora, state.gradeFaixas] },
    centro: {
      oc: [
        { id: 101, data: 'Hoje · 06:35', sistema: 'Rede aérea', local: 'Linha Centro · Camaragibe', sintoma: 'Oscilação de tensão no ramal', passageiros: 1700 },
        { id: 102, data: 'Ontem · 17:50', sistema: 'Sistema de portas · Trem 05', local: 'Frota Elétrica', sintoma: 'Falha de fechamento de portas', passageiros: 900 },
        { id: 103, data: '29/11 · 18:05', sistema: 'Sistema de portas · Trem 05', local: 'Frota Elétrica', sintoma: 'Sensor de porta sem resposta', passageiros: 1100 },
        { id: 104, data: '26/11 · 08:20', sistema: 'Sistema de portas · Trem 05', local: 'Frota Elétrica', sintoma: 'Atraso no travamento da porta', passageiros: 800 },
        { id: 105, data: 'Hoje · 07:10', sistema: 'Circuito de via', local: 'Estação Recife', sintoma: 'Falha de leitura no circuito', passageiros: 1300 },
        { id: 106, data: '27/11 · 17:15', sistema: 'Circuito de via', local: 'Estação Recife', sintoma: 'Retenção na chave AMV', passageiros: 1000 }
      ],
      fila: [
        { id: 'sistema-portas-05', rank: '1º Sistema de portas · Trem 05', riscoLabel: 'Atenção', riscoClass: 'badge-amber', impacto: '3 ocorrências em 30 dias · 2.800 passageiros afetados', motivo: 'Padrão detectado automaticamente: falha de fechamento.', janela: 'Hoje · 00h00 às 04h00', janelaOk: true, equipe: 'Equipe Portas A', equipeOk: true, pendencias: [] },
        { id: 'circuito-recife', rank: '2º Circuito de via · Estação Recife', riscoLabel: 'Monitorado', riscoClass: 'badge-green', impacto: '2 ocorrências · 2.300 passageiros afetados', motivo: 'Padrão detectado automaticamente: recorrência no pico.', janela: 'Amanhã · 00h30 às 04h00', janelaOk: true, equipe: 'Equipe Sinalização C', equipeOk: true, pendencias: [{ id: 'pc1', descricao: 'Módulo de detecção de via (estoque 1, necessário 2)', tipo: 'Peça faltando', resolvida: false }] },
        { id: 'rede-camaragibe', rank: '3º Rede aérea · Ramal Camaragibe', riscoLabel: 'Monitorado', riscoClass: 'badge-green', impacto: '1 ocorrência · 1.700 passageiros afetados', motivo: 'Inspeção preventiva programada.', janela: 'Quinta · 00h00 às 04h00', janelaOk: true, equipe: 'Equipe Rede Aérea A', equipeOk: true, pendencias: [] }
      ],
      os: [], sel: 'sistema-portas-05', kpis: { disponibilidade: 83, pontualidade: 85, prazoPreventivo: 80, satisfacao: 72 }, grade: [false, null, {}]
    }
  };
  function guardar(l) { const c = ctx[l]; c.oc = ocorrenciasBrutas.slice(); c.fila = priorityQueue.slice(); c.os = state.osAgendadas; c.sel = state.selectedPriorityId; c.kpis = state.kpis; c.grade = [state.gradeEnviada, state.gradeEnviadaHora, state.gradeFaixas]; }
  function carregar(l) {
    const c = ctx[l];
    ocorrenciasBrutas.splice(0, ocorrenciasBrutas.length, ...c.oc);
    priorityQueue.splice(0, priorityQueue.length, ...c.fila);
    state.osAgendadas = c.os; state.selectedPriorityId = c.sel; state.kpis = c.kpis;
    [state.gradeEnviada, state.gradeEnviadaHora, state.gradeFaixas] = c.grade;
  }
  const hfc = window.handleFilterChange;
  window.handleFilterChange = function () {
    const nova = document.getElementById('filter-linha').value;
    if (nova !== state.linha) { guardar(state.linha); carregar(nova); }
    hfc();
  };

  /* ---------- 3. Textos ---------- */
  const TEXTOS = {
    'Metrô em Dia · CCO': 'Diretoria de Operações', 'Modo CCO': 'Aparência', 'Dados sincronizados': 'Sincronizado',
    'Metas': 'Desempenho', 'Metas de desempenho': 'Desempenho operacional',
    'Placar operacional consolidado · Atualizado pelas ações do turno': 'Indicadores consolidados do turno',
    'Situação por linha': 'Situação da linha',
    'Onde e quando falta trem?': 'Demanda e capacidade por faixa horária',
    'Raio-X da operação · Entradas nas catracas + previsão de eventos': 'Entradas nas catracas, capacidade instalada e eventos programados',
    'Entradas nas catracas × Capacidade': 'Entradas nas catracas × capacidade instalada',
    'Ponto crítico detectado': 'Alerta de lotação', 'Operação normal': 'Sem alertas',
    'Simulando com evento (Desativar)': 'Marcar como ciente', 'Aplicar impacto no gráfico': 'Marcar como ciente',
    '+ Cadastrar evento': '+ Novo evento', 'Simular redistribuição de frota': 'Simular grade horária',
    'Use o botão azul no rodapé para simular o ajuste de frota.': 'Use “Simular grade horária” na barra inferior para avaliar o ajuste.',
    'Dá para resolver sem comprar metrô?': 'Simulação de grade horária', 'Cenário otimizado': 'Cenário proposto',
    'Redistribuir frota →': 'Redistribuição',
    'A frota e a via vão aguentar essa grade?': 'Manutenção preventiva', '+ Nova manutenção': '+ Nova ordem',
    'Registre ocorrências individuais — o sistema agrupa repetições e identifica padrões sozinho': 'Registro de ocorrências e padrões de recorrência'
  };
  const REGRAS = [[/^Faltam (\d+) p\.p\.$/, '$1 pts abaixo da meta'], [/^(-?\d+) p\.p\.$/, '$1 pts de lotação']];
  function trocarTextos(raiz) {
    const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      const t = n.nodeValue.trim();
      if (!t) continue;
      if (TEXTOS[t]) { n.nodeValue = n.nodeValue.replace(t, TEXTOS[t]); continue; }
      for (const [re, r] of REGRAS) if (re.test(t)) { n.nodeValue = n.nodeValue.replace(t, t.replace(re, r)); break; }
    }
  }

  /* ---------- 4. Cabeçalho e ajustes por tela ---------- */
  const ICONES = {
    metas: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    demanda: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    falhas: '<path d="M12 3 2 20h20L12 3zM12 10v4M12 17h.01"/>',
    manutencao: '<path d="M14.7 6.3a4 4 0 0 0-5 5L3 18l3 3 6.7-6.7a4 4 0 0 0 5-5l-2.5 2.5-2.2-.5-.5-2.2 2.2-2.8z"/>'
  };
  let matricula = '000000';
  const atualizarUsuario = () => { const c = document.getElementById('user-info'); if (c) c.innerHTML = '<b>Diretor de Operações</b>Mat. ' + matricula; };

  function montarCabecalho() {
    document.querySelectorAll('.nav-item').forEach(b => {
      if (b.querySelector('.ico')) return;
      b.insertAdjacentHTML('afterbegin', '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + ICONES[b.dataset.nav] + '</svg>');
    });
    const top = document.querySelector('.topbar');
    if (top && !top.querySelector('.topbar-right')) {
      const dir = document.createElement('div');
      dir.className = 'topbar-right';
      dir.innerHTML = '<span class="clock" id="relogio"></span><div class="user-chip"><div class="avatar">DO</div><div id="user-info"></div><button class="sair" id="sair">Sair</button></div>';
      dir.prepend(top.querySelector('.sync-status'));
      top.appendChild(dir);
      const tick = () => { document.getElementById('relogio').textContent = new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }); };
      tick(); setInterval(tick, 30000);
      document.getElementById('sair').onclick = mostrarLogin;
      atualizarUsuario();
    }
  }

  function ajustes() {
    const cfg = lineConfigs[state.linha];
    document.getElementById('filter-faixa').style.display = (state.activeTab === 'demanda' && state.demandaSubView === 'simulacao') ? '' : 'none';
    const sub = document.querySelector('.screen-subtitle');
    if (sub && !sub.textContent.includes(cfg.nome)) sub.textContent += ' · ' + cfg.nome;
    document.querySelectorAll('.event-alert-banner button[onclick^="toggleEvento"]').forEach(b => {
      const ev = eventosOperacionais.find(e => e.id === /'([^']+)'/.exec(b.getAttribute('onclick'))[1]);
      if (ev && ev.visto) {
        const banner = b.closest('.event-alert-banner');
        banner.classList.add('visto');
        const tag = banner.querySelector('.badge-amber');
        if (tag) tag.className = 'badge badge-gray';
        b.replaceWith(Object.assign(document.createElement('span'), { className: 'badge badge-green', textContent: 'Ciente às ' + ev.vistoHora }));
      }
    });
    // Bolinha do menu e rótulo do cartão de alerta
    const { critica, pendente } = pontoDemanda();
    const rotulo = document.querySelector('.alert-card:not(.ok) .alert-label');
    if (rotulo && critica && !pendente) rotulo.textContent += ' · evento ciente';
  }

  // Bolinha de "Demanda": vermelha enquanto houver lotação crítica sem tratamento na linha em exibição.
  // Crítica causada por evento some quando o alerta é marcado como ciente;
  // crítica da demanda regular só some quando uma nova grade é solicitada.
  function pontoDemanda() {
    const evs = eventosOperacionais.filter(e => e.linha === state.linha && e.ativo);
    let critica = false, pendente = false;
    getComputedHours().forEach(h => {
      if (h.lotacao <= 110) return;
      critica = true;
      const [a, b] = h.faixa.match(/\d+/g).map(Number);
      const doEvento = evs.filter(e => Math.min(b, e.fim) > Math.max(a, e.ini));
      const regularCritica = h.entradas / h.capacidade * 100 > 110;
      if (regularCritica || !doEvento.length || !doEvento.every(e => e.visto)) pendente = true;
    });
    const dot = document.getElementById('nav-dot-demanda');
    if (dot) dot.className = pendente ? 'nav-dot' : 'nav-dot ok';
    return { critica, pendente };
  }

  /* ---------- 5. Barra inferior contextual ---------- */
  const rf = window.renderFooter;
  window.renderFooter = function () {
    rf();
    const tab = state.activeTab, sem = tab === 'metas' || tab === 'falhas';
    document.querySelector('.fixed-footer').classList.toggle('oculto', sem);
    document.querySelector('.main-wrapper').classList.toggle('sem-rodape', sem);
    if (sem) return;
    const it = (l, v) => '<div><div class="fk-label">' + l + '</div><div class="fk-val">' + v + '</div></div>';
    const box = document.getElementById('footer-kpis');
    if (tab === 'demanda') {
      const cfg = lineConfigs[state.linha];
      const h = getComputedHours().find(x => x.faixa === state.faixa);
      let html = it('Linha', cfg.nome) + it('Faixa horária', state.faixa.replace('-', '–'));
      if (h && state.demandaSubView === 'simulacao') {
        const tn = state.targetTrensHora;
        html += it('Oferta proposta', tn + ' trens/h') + it('Lotação prevista', Math.round(h.entradasTotais / (tn * cfg.capacidadePorTrem) * 100) + '%');
      } else if (h) html += it('Lotação prevista', h.lotacao + '%');
      box.innerHTML = html;
    } else {
      const sel = priorityQueue.find(p => p.id === state.selectedPriorityId) || priorityQueue[0];
      const s = state.osAgendadas.includes(sel.id) ? 'Agendada' : (isItemReady(sel) ? 'Pronto para agendar' : 'Com pendências');
      box.innerHTML = it('Item selecionado', sel.rank.replace(/^\d+º /, '')) + it('Situação', s);
    }
  };

  /* ---------- 6. Agendamento editável (com validação da janela noturna da linha) ---------- */
  let osN = 141;
  const pad2 = n => String(n).padStart(2, '0');
  const dataLocal = () => { const d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); };
  const minutos = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  // O período escolhido (pode virar a meia-noite) precisa caber na janela noturna da linha.
  function dentroDaJanela(ini, fim, cfg) {
    const j = cfg.janelaManutencao.split('–').map(t => minutos(t.trim().replace('h', ':')));
    const w1 = j[0]; let w2 = j[1]; if (w2 <= w1) w2 += 1440;
    const s0 = minutos(ini); let e0 = minutos(fim); if (e0 <= s0) e0 += 1440;
    return (s0 >= w1 && e0 <= w2) || (s0 + 1440 >= w1 && e0 + 1440 <= w2);
  }
  window.confirmScheduleOS = function (v) {
    const cfg = lineConfigs[state.linha];
    const sel = priorityQueue.find(p => p.id === state.selectedPriorityId) || priorityQueue[0];
    const m = /(\d{2})h(\d{2}) às (\d{2})h(\d{2})/.exec(sel.janela) || [];
    if (!(v && v.ini)) v = { data: dataLocal(), ini: m[1] ? m[1] + ':' + m[2] : '00:00', fim: m[3] ? m[3] + ':' + m[4] : '04:00', equipe: sel.equipe };
    const equipes = ['Equipe Rede Aérea A', 'Equipe Rede Aérea B', 'Equipe Tração A', 'Equipe Sinalização C', 'Equipe Portas A', 'Equipe Manutenção A', 'Equipe Plantão Noturno'];
    if (!equipes.includes(v.equipe)) equipes.unshift(v.equipe);
    openModal({
      title: 'Agendar manutenção preventiva',
      body: 'Ordem de serviço para ' + sel.rank.replace(/^\d+º /, '') + '. Ajuste a janela e a equipe antes de confirmar.',
      dynamicHtml:
        '<div class="form-group"><label class="form-label">Data</label><input id="os-data" type="date" class="form-input" value="' + v.data + '"></div>' +
        '<div class="form-row-2"><div class="form-group"><label class="form-label">Início</label><input id="os-ini" type="time" class="form-input" value="' + v.ini + '"></div>' +
        '<div class="form-group"><label class="form-label">Término</label><input id="os-fim" type="time" class="form-input" value="' + v.fim + '"></div></div>' +
        '<div class="prio-meta" style="margin:-4px 0 14px;">Janela noturna da ' + cfg.nome + ': ' + cfg.janelaManutencao + '</div>' +
        '<div class="form-group"><label class="form-label">Equipe responsável</label><select id="os-eq" class="form-select">' +
        equipes.map(e => '<option' + (e === v.equipe ? ' selected' : '') + '>' + e + '</option>').join('') + '</select></div>',
      confirmLabel: 'Gerar ordem de serviço',
      onConfirm: () => {
        const n = { data: val('os-data'), ini: val('os-ini'), fim: val('os-fim'), equipe: val('os-eq') };
        if (!n.data || !n.ini || !n.fim) { showToast('Informe a data e os horários da janela.'); return window.confirmScheduleOS(n); }
        if (!dentroDaJanela(n.ini, n.fim, cfg)) {
          showToast('Horário fora da janela noturna da linha (' + cfg.janelaManutencao + '). Ajuste o horário ou altere a janela em Desempenho.');
          return window.confirmScheduleOS(n);
        }
        const [, mes, dia] = n.data.split('-');
        sel.janela = dia + '/' + mes + ' · ' + n.ini.replace(':', 'h') + ' às ' + n.fim.replace(':', 'h');
        sel.equipe = n.equipe;
        if (!state.osAgendadas.includes(sel.id)) state.osAgendadas.push(sel.id);
        state.kpis.disponibilidade = Math.min(98, state.kpis.disponibilidade + 5);
        state.kpis.prazoPreventivo = Math.min(98, state.kpis.prazoPreventivo + 8);
        showToast('OS-2026-' + (++osN) + ' gerada · ' + n.equipe + ' · ' + sel.janela);
        render();
      }
    });
  };

  /* ---------- 7. Modais: evento com horário livre e mais opções em Falhas ---------- */
  const SISTEMAS = {
    'Energia e via': ['Rede aérea', 'Subestação retificadora', 'Pantógrafo', 'Via permanente (trilhos)', 'Circuito de via', 'Aparelho de mudança de via (AMV)'],
    'Material rodante': ['Tração · Trem 08', 'Sistema de portas · Trem 05', 'Sistema de freios', 'Ar-condicionado', 'Truques, rodas e eixos', 'Iluminação interna'],
    'Sinalização e comunicação': ['Sinalização e controle de trens', 'Rádio e comunicação', 'Painéis de informação ao passageiro'],
    'Estações': ['Escadas rolantes', 'Elevadores', 'Catracas e bilhetagem', 'Iluminação das estações', 'Drenagem e infiltrações']
  };
  const LOCAIS = {
    sul: ['Linha Sul · Setor Sul', 'Linha Sul · Cajueiro Seco', 'Linha Sul · Prazeres', 'Linha Sul · Aeroporto', 'Estação Joana Bezerra', 'Estação Recife', 'Frota Elétrica', 'Pátio de manutenção'],
    centro: ['Linha Centro · Camaragibe', 'Linha Centro · Jaboatão', 'Linha Centro · Afogados', 'Linha Centro · Coqueiral', 'Estação Recife', 'Estação Joana Bezerra', 'Frota Elétrica', 'Pátio de manutenção']
  };
  // Estações reais da CBTU Recife (a estação principal se chama "Recife")
  const ESTACOES = {
    centro: ['Recife', 'Joana Bezerra', 'Afogados', 'Ipiranga', 'Mangueira', 'Santa Luzia', 'Werneck', 'Barro', 'Tejipió', 'Coqueiral', 'Alto do Céu', 'Curado', 'Rodoviária', 'Cosme e Damião', 'Camaragibe', 'Cavaleiro', 'Floriano', 'Engenho Velho', 'Jaboatão'],
    sul: ['Recife', 'Joana Bezerra', 'Largo da Paz', 'Imbiribeira', 'Antônio Falcão', 'Shopping', 'Tancredo Neves', 'Aeroporto', 'Porta Larga', 'Monte dos Guararapes', 'Prazeres', 'Cajueiro Seco']
  };
  function modalOcorrencia() {
    document.getElementById('oc-sistema').innerHTML = Object.entries(SISTEMAS).map(([g, l]) => '<optgroup label="' + g + '">' + l.map(x => '<option>' + x + '</option>').join('') + '</optgroup>').join('');
    document.getElementById('oc-local').innerHTML = LOCAIS[state.linha].map(x => '<option>' + x + '</option>').join('');
  }
  function modalEvento() {
    document.getElementById('ev-faixa').closest('.form-group').innerHTML =
      '<label class="form-label">Horário (início e fim)</label><div class="hora-par"><input id="ev-ini" class="form-input" inputmode="numeric" maxlength="5" placeholder="18:00"><span>às</span><input id="ev-fim" class="form-input" inputmode="numeric" maxlength="5" placeholder="20:00"></div>';
    ['ev-ini', 'ev-fim'].forEach(id => document.getElementById(id).addEventListener('input', e => {
      const d = e.target.value.replace(/\D/g, '').slice(0, 4);
      e.target.value = d.length > 2 ? d.slice(0, 2) + ':' + d.slice(2) : d;
    }));
    document.getElementById('ev-estacao').closest('.form-group').innerHTML =
      '<label class="form-label">Estação principal</label><select id="ev-estacao" class="form-select"></select>';
    const preencherEstacoes = () => { document.getElementById('ev-estacao').innerHTML = ESTACOES[val('ev-linha')].map(x => '<option>' + x + '</option>').join(''); };
    document.getElementById('ev-linha').addEventListener('change', preencherEstacoes);
    preencherEstacoes();
    const btn = document.getElementById('modal-confirm-btn');
    btn.textContent = 'Ativar alerta';
    btn.onclick = () => {
      const t = val('ev-titulo').trim(), ini = hora(val('ev-ini')), fim = hora(val('ev-fim'));
      if (!t) return showToast('Informe o nome do evento.');
      if (ini == null || fim == null || fim <= ini) return showToast('Informe horários válidos (ex.: 18:00 às 20:00), com o término depois do início.');
      const linha = val('ev-linha');
      closeModal();
      eventosOperacionais.unshift({ id: 'ev-' + Date.now(), titulo: t, categoria: 'Evento Especial', linha, ini, fim, faixa: hh(ini) + '–' + hh(fim), estacao: val('ev-estacao'), publicoExtra: Number(val('ev-publico')) || 3000, ativo: true, observacao: 'Cadastrado pela Diretoria de Operações · Janela noturna de manutenção pode sofrer redução' });
      document.getElementById('filter-linha').value = linha;
      window.handleFilterChange();
      showToast('Alerta de evento “' + t + '” ativado na ' + lineConfigs[linha].nome + '.');
    };
  }
  const om = window.openModal;
  window.openModal = function (o) {
    om(o);
    if (document.getElementById('ev-titulo')) modalEvento();
    if (document.getElementById('oc-sistema')) modalOcorrencia();
    trocarTextos(document.getElementById('confirm-modal'));
  };

  /* ---------- 8. Login ---------- */
  function mostrarLogin() {
    document.body.classList.add('locked');
    let el = document.getElementById('login');
    if (!el) {
      el = document.createElement('div');
      el.id = 'login'; el.className = 'login-screen';
      el.innerHTML =
        '<form class="login-card" autocomplete="off" novalidate>' +
        '<div class="login-brand">CBTU</div><div class="login-sub">Companhia Brasileira de Trens Urbanos · Recife</div>' +
        '<h1>Acessar o sistema</h1><p class="login-txt">Informe suas credenciais corporativas.</p>' +
        '<div class="form-group"><label class="form-label" for="lg-mat">Matrícula</label><input id="lg-mat" class="form-input" inputmode="numeric" maxlength="6" placeholder="000000"></div>' +
        '<div class="form-group"><label class="form-label" for="lg-senha">Senha</label><div class="pw"><input id="lg-senha" type="password" class="form-input" placeholder="••••••••"><button type="button" class="pw-btn" id="lg-ver">Mostrar</button></div></div>' +
        '<div class="login-erro" id="lg-erro" role="alert"></div>' +
        '<button class="btn-primary login-btn" type="submit" id="lg-ok">Entrar</button>' +
        '</form>';
      document.body.appendChild(el);
      document.getElementById('lg-ver').onclick = () => {
        const s = document.getElementById('lg-senha'), b = document.getElementById('lg-ver');
        s.type = s.type === 'password' ? 'text' : 'password';
        b.textContent = s.type === 'password' ? 'Mostrar' : 'Ocultar';
      };
      el.querySelector('form').onsubmit = ev => {
        ev.preventDefault();
        const mat = val('lg-mat').trim(), erro = document.getElementById('lg-erro');
        if (!/^\d{6}$/.test(mat) || val('lg-senha').length < 4) { erro.textContent = 'Matrícula ou senha inválida.'; return; }
        erro.textContent = '';
        const b = document.getElementById('lg-ok'); b.disabled = true; b.textContent = 'Entrando…';
        setTimeout(() => {
          matricula = mat; atualizarUsuario();
          el.style.display = 'none';
          document.body.classList.remove('locked');
          b.disabled = false; b.textContent = 'Entrar';
          navigateTo('metas');
        }, 600);
      };
    }
    el.style.display = 'flex';
    document.getElementById('lg-senha').value = '';
    document.getElementById('lg-erro').textContent = '';
  }

  /* ---------- Inicialização ---------- */
  // A Linha Centro é a primeira a ser exibida; os dados da Sul ficam guardados em ctx.sul.
  carregar('centro');
  document.getElementById('filter-linha').value = 'centro';
  resetTargetTrens();
  const original = window.render;
  window.render = function () { original.apply(this, arguments); trocarTextos(document.body); montarCabecalho(); ajustes(); };
  window.render();
  mostrarLogin();
})();
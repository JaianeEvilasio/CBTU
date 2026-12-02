/* polish.js — carregue DEPOIS do seu <script>, logo antes de </body>.
   Não altera a lógica do protótipo: login, ícones, cabeçalho, textos, dados por linha,
   barra inferior contextual e agendamento editável. */
(function () {
  /* ---------- 1. Dados por linha ---------- */
  // Sul: só demanda alta (sem evento). Centro: só evento (sem demanda alta).
  const iEv = eventosOperacionais.findIndex(e => e.id === 'ev-recife-antigo');
  if (iEv > -1) eventosOperacionais.splice(iEv, 1);
  const baseCentro = { '06h-07h': 4200, '07h-08h': 5400, '08h-09h': 4900, '09h-10h': 3800, '12h-13h': 3600, '17h-18h': 5200, '18h-19h': 4800 };
  lineConfigs.centro.horas.forEach(h => { h.entradas = baseCentro[h.faixa]; });

  /* ---------- 2. Textos ---------- */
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
    'Use o botão azul no rodapé para simular o ajuste de frota.': 'Use “Simular grade horária” na barra inferior para avaliar o ajuste.',
    'Dá para resolver sem comprar metrô?': 'Simulação de grade horária',
    'Cenário otimizado': 'Cenário proposto',
    'Redistribuir frota →': 'Redistribuição',
    'Simular intervalo entre trens': 'Intervalo entre trens (min)',
    'Enviar nova grade de horários ao CCO': 'Enviar grade ao CCO',
    'A frota e a via vão aguentar essa grade?': 'Manutenção preventiva',
    '+ Nova manutenção': '+ Nova ordem',
    'Placar operacional consolidado · Atualizado pelas ações do turno': 'Indicadores consolidados do turno',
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

  /* ---------- 3. Cabeçalho, ícones e navegação ---------- */
  const ICONES = {
    metas: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    demanda: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    falhas: '<path d="M12 3 2 20h20L12 3zM12 10v4M12 17h.01"/>',
    manutencao: '<path d="M14.7 6.3a4 4 0 0 0-5 5L3 18l3 3 6.7-6.7a4 4 0 0 0 5-5l-2.5 2.5-2.2-.5-.5-2.2 2.2-2.8z"/>'
  };
  const NOMES = { demanda: 'Demanda', metas: 'Metas', falhas: 'Falhas', manutencao: 'Manutenção' };
  let usuario = { mat: '000000', setor: 'CCO · Operações' };

  function atualizarUsuario() {
    const c = document.getElementById('user-info');
    if (c) c.innerHTML = '<b>Operador ' + usuario.mat + '</b>' + usuario.setor;
  }
  function montarCabecalho() {
    document.querySelectorAll('.nav-item').forEach(b => {
      if (b.querySelector('.ico')) return;
      b.insertAdjacentHTML('afterbegin', '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + ICONES[b.dataset.nav] + '</svg>');
    });
    const top = document.querySelector('.topbar');
    if (top && !top.querySelector('.topbar-right')) {
      const dir = document.createElement('div');
      dir.className = 'topbar-right';
      dir.innerHTML = '<span class="clock" id="relogio"></span><div class="user-chip"><div class="avatar">OP</div><div id="user-info"></div><button class="sair" id="sair">Sair</button></div>';
      dir.prepend(top.querySelector('.sync-status'));
      top.appendChild(dir);
      const tick = () => { document.getElementById('relogio').textContent = new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }); };
      tick(); setInterval(tick, 30000);
      document.getElementById('sair').onclick = mostrarLogin;
      atualizarUsuario();
    }
    const cab = document.querySelector('.screen-header');
    if (cab && !(cab.previousElementSibling && cab.previousElementSibling.classList.contains('crumbs'))) {
      const c = document.createElement('div');
      c.className = 'crumbs';
      c.textContent = 'CCO  ›  ' + NOMES[state.activeTab];
      cab.before(c);
    }
  }

  /* ---------- 4. Barra inferior contextual ---------- */
  const rf = window.renderFooter;
  window.renderFooter = function () {
    rf();
    const tab = state.activeTab;
    const sem = tab === 'metas' || tab === 'falhas';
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
        const tn = Math.round(60 / state.targetHeadway);
        html += it('Intervalo proposto', state.targetHeadway + ' min') + it('Lotação prevista', Math.round(h.entradasTotais / (tn * cfg.capacidadePorTrem) * 100) + '%');
      } else if (h) html += it('Lotação prevista', h.lotacao + '%');
      box.innerHTML = html;
    } else {
      const sel = priorityQueue.find(p => p.id === state.selectedPriorityId) || priorityQueue[0];
      const st = state.osAgendadas.includes(sel.id) ? 'Agendada' : (isItemReady(sel) ? 'Pronto para agendar' : 'Com pendências');
      box.innerHTML = it('Item selecionado', sel.rank.replace(/^\d+º /, '')) + it('Situação', st);
    }
  };

  /* ---------- 5. Agendamento editável ---------- */
  let osN = 141;
  const val = id => document.getElementById(id).value;
  window.confirmScheduleOS = function (v) {
    const sel = priorityQueue.find(p => p.id === state.selectedPriorityId) || priorityQueue[0];
    const m = /(\d{2})h(\d{2}) às (\d{2})h(\d{2})/.exec(sel.janela) || [];
    if (!(v && v.ini)) v = { data: new Date().toISOString().slice(0, 10), ini: m[1] ? m[1] + ':' + m[2] : '00:30', fim: m[3] ? m[3] + ':' + m[4] : '04:00', equipe: sel.equipe };
    const equipes = ['Equipe Rede Aérea B', 'Equipe Tração A', 'Equipe Sinalização C', 'Equipe Manutenção A', 'Equipe Plantão Noturno'];
    if (!equipes.includes(v.equipe)) equipes.unshift(v.equipe);
    openModal({
      title: 'Agendar manutenção preventiva',
      body: 'Ordem de serviço para ' + sel.rank.replace(/^\d+º /, '') + '. Ajuste a janela e a equipe antes de confirmar.',
      dynamicHtml:
        '<div class="form-group"><label class="form-label">Data</label><input id="os-data" type="date" class="form-input" value="' + v.data + '"></div>' +
        '<div class="form-row-2"><div class="form-group"><label class="form-label">Início</label><input id="os-ini" type="time" class="form-input" value="' + v.ini + '"></div>' +
        '<div class="form-group"><label class="form-label">Término</label><input id="os-fim" type="time" class="form-input" value="' + v.fim + '"></div></div>' +
        '<div class="form-group"><label class="form-label">Equipe responsável</label><select id="os-eq" class="form-select">' +
        equipes.map(e => '<option' + (e === v.equipe ? ' selected' : '') + '>' + e + '</option>').join('') + '</select></div>',
      confirmLabel: 'Gerar ordem de serviço',
      onConfirm: () => {
        const n = { data: val('os-data'), ini: val('os-ini'), fim: val('os-fim'), equipe: val('os-eq') };
        if (!n.data || !n.ini || !n.fim || n.fim <= n.ini) { showToast('Informe a data e um horário de término posterior ao início.'); return window.confirmScheduleOS(n); }
        const [, mes, dia] = n.data.split('-');
        sel.janela = dia + '/' + mes + ' · ' + n.ini.replace(':', 'h') + ' às ' + n.fim.replace(':', 'h');
        sel.equipe = n.equipe;
        if (!state.osAgendadas.includes(sel.id)) state.osAgendadas.push(sel.id);
        state.kpis.disponibilidade = Math.min(98, state.kpis.disponibilidade + 7);
        state.kpis.prazoPreventivo = Math.min(98, state.kpis.prazoPreventivo + 12);
        showToast('OS-2026-' + (++osN) + ' gerada · ' + n.equipe + ' · ' + sel.janela);
        render();
      }
    });
  };

  /* ---------- 6. Login ---------- */
  function mostrarLogin() {
    document.body.classList.add('locked');
    let el = document.getElementById('login');
    if (!el) {
      el = document.createElement('div');
      el.id = 'login'; el.className = 'login-screen';
      el.innerHTML =
        '<form class="login-card" autocomplete="off" novalidate>' +
        '<div class="login-brand">CBTU</div><div class="login-sub">Centro de Controle Operacional · Recife</div>' +
        '<h1>Acessar o sistema</h1><p class="login-txt">Informe suas credenciais corporativas.</p>' +
        '<div class="form-group"><label class="form-label" for="lg-mat">Matrícula</label><input id="lg-mat" class="form-input" inputmode="numeric" maxlength="6" placeholder="000000"></div>' +
        '<div class="form-group"><label class="form-label" for="lg-senha">Senha</label><div class="pw"><input id="lg-senha" type="password" class="form-input" placeholder="••••••••"><button type="button" class="pw-btn" id="lg-ver">Mostrar</button></div></div>' +
        '<div class="form-group"><label class="form-label" for="lg-setor">Setor</label><select id="lg-setor" class="form-select"><option>CCO · Operações</option><option>Manutenção</option><option>Planejamento</option></select></div>' +
        '<div class="login-erro" id="lg-erro" role="alert"></div>' +
        '<button class="btn-primary login-btn" type="submit" id="lg-ok">Entrar</button>' +
        '<p class="login-nota">Protótipo: use qualquer matrícula de 6 dígitos e senha com 4 ou mais caracteres.</p></form>';
      document.body.appendChild(el);
      document.getElementById('lg-ver').onclick = () => {
        const s = document.getElementById('lg-senha'), b = document.getElementById('lg-ver');
        s.type = s.type === 'password' ? 'text' : 'password';
        b.textContent = s.type === 'password' ? 'Mostrar' : 'Ocultar';
      };
      el.querySelector('form').onsubmit = ev => {
        ev.preventDefault();
        const mat = val('lg-mat').trim(), senha = val('lg-senha'), erro = document.getElementById('lg-erro');
        if (!/^\d{6}$/.test(mat) || senha.length < 4) { erro.textContent = 'Matrícula ou senha inválida.'; return; }
        erro.textContent = '';
        const b = document.getElementById('lg-ok'); b.disabled = true; b.textContent = 'Entrando…';
        setTimeout(() => {
          usuario = { mat, setor: val('lg-setor') };
          atualizarUsuario();
          el.style.display = 'none';
          document.body.classList.remove('locked');
          b.disabled = false; b.textContent = 'Entrar';
          navigateTo(usuario.setor === 'Manutenção' ? 'manutencao' : 'demanda', 'raiox');
        }, 600);
      };
    }
    el.style.display = 'flex';
    document.getElementById('lg-senha').value = '';
    document.getElementById('lg-erro').textContent = '';
  }

  /* ---------- Inicialização ---------- */
  const original = window.render;
  window.render = function () { original.apply(this, arguments); trocarTextos(document.body); montarCabecalho(); };
  window.render();
  mostrarLogin();
})();
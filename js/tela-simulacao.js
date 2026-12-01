function renderSimulacao() {
  const cfg = lineConfigs[state.linha];
  const baseHour = cfg.horas.find(h => h.faixa === state.faixa) || cfg.horas[1];

  const trensAtual = baseHour.trensHora;
  const intAtual = Math.round(60 / trensAtual);
  const lotAtual = Math.round((baseHour.entradas / (trensAtual * cfg.capacidadePorTrem)) * 100);

  const intNovo = state.targetHeadway;
  const trensNovo = Math.round(60 / intNovo);
  const trensNecessarios = Math.ceil(cfg.voltaCompletaMin / intNovo);
  const viavel = trensNecessarios <= cfg.frotaDisponivel;
  const lotNova = Math.round((baseHour.entradas / (trensNovo * cfg.capacidadePorTrem)) * 100);
  const diff = lotNova - lotAtual;

  return `
    <div class="screen-header">
      <div>
        <h1 class="screen-title">Dá para resolver sem comprar metrô?</h1>
        <p class="screen-subtitle">Ajuste de oferta nos picos · ${cfg.nome} (${state.faixa})</p>
      </div>
      <button class="btn-secondary" onclick="navigateTo('demanda', 'raiox')">← Voltar</button>
    </div>

    <div class="sim-grid">
      <div class="sim-card">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="card-title">Cenário atual</span>
          <span class="badge ${lotAtual > 100 ? 'badge-red' : 'badge-green'}">${lotAtual > 100 ? 'Crítico' : 'OK'}</span>
        </div>
        <div class="sim-stats">
          <div class="stat-box"><div class="stat-label">Intervalo</div><div class="stat-value">${intAtual} min</div></div>
          <div class="stat-box"><div class="stat-label">Metrôs/h</div><div class="stat-value">${trensAtual}</div></div>
          <div class="stat-box"><div class="stat-label">Lotação</div><div class="stat-value">${lotAtual}%</div></div>
        </div>
      </div>

      <div class="sim-center">
        <div style="font-size:12px; font-weight:600; color:var(--brand-blue);">Redistribuir frota →</div>
        <div class="delta-badge">${diff} p.p.</div>
      </div>

      <div class="sim-card highlight">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="card-title" style="color:var(--brand-blue);">Cenário otimizado</span>
          <span class="badge ${!viavel ? 'badge-red' : 'badge-green'}">${!viavel ? 'Frota insuficiente' : 'Frota atual'}</span>
        </div>
        <div class="sim-stats">
          <div class="stat-box"><div class="stat-label">Intervalo</div><div class="stat-value" style="color:var(--brand-blue);">${intNovo} min</div></div>
          <div class="stat-box"><div class="stat-label">Metrôs/h</div><div class="stat-value">${trensNovo}</div></div>
          <div class="stat-box"><div class="stat-label">Lotação</div><div class="stat-value">${lotNova}%</div></div>
        </div>
      </div>
    </div>

    <div class="sim-bottom">
      <div class="card">
        <div class="card-title">Simular intervalo entre trens</div>
        <input type="range" min="4" max="10" step="1" value="${state.targetHeadway}" oninput="updateHeadway(this.value)" />
        <div class="ticks">
          <span>4 min</span><span>5 min</span><span>6 min</span><span>7 min</span><span>8 min</span><span>10 min</span>
        </div>
      </div>

      <div class="card">
        <div class="card-title">Restrições da frota</div>
        <div class="info-list">
          <div class="info-row"><span>Frota total / disponível</span><strong>${cfg.frotaTotal} / ${cfg.frotaDisponivel} trens</strong></div>
          <div class="info-row"><span>Volta completa</span><strong>${cfg.voltaCompletaMin} min</strong></div>
          <div class="info-row"><span>Trens usados na grade</span><strong>${trensNecessarios} trens</strong></div>
        </div>
      </div>
    </div>
  `;
}

function updateHeadway(val) {
  state.targetHeadway = Number(val);
  render();
}

function confirmSendGrade() {
  const cfg = lineConfigs[state.linha];
  openModal({
    title: `Aplicar nova grade para ${cfg.nome}, 07h–09h?`,
    body: 'O CCO passará a operar com os novos intervalos redistribuídos.',
    dynamicHtml: `<div class="diff-box">Intervalo no pico: <strong>${cfg.intervaloAtual} min → ${state.targetHeadway} min</strong></div>`,
    confirmLabel: 'Enviar ao CCO',
    onConfirm: () => {
      const now = new Date();
      state.gradeEnviada = true;
      state.gradeEnviadaHora = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      state.kpis.pontualidade = 92;
      state.kpis.satisfacao = 81;
      showToast(`Enviada às ${state.gradeEnviadaHora}, aguardando aceite do CCO.`);
      navigateTo('manutencao');
    }
  });
}
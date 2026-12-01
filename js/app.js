function getComputedHours() {
  const cfg = lineConfigs[state.linha];
  return cfg.horas.map(h => {
    const isPeak = ['07h-08h', '08h-09h', '17h-18h'].includes(h.faixa);
    const trensHoraEfetivo = (state.gradeEnviada && isPeak)
      ? Math.round(60 / state.targetHeadway)
      : h.trensHora;

    const capacidade = trensHoraEfetivo * cfg.capacidadePorTrem;
    const lotacao = Math.round((h.entradas / capacidade) * 100);
    return { ...h, capacidade, trensHoraEfetivo, lotacao };
  });
}

function showToast(msg) {
  const el = document.getElementById('toast-banner');
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => { el.style.display = 'none'; }, 3500);
}

function toggleDarkMode() {
  state.darkMode = !state.darkMode;
  document.body.classList.toggle('cco-dark', state.darkMode);
  document.getElementById('cco-mode-state').textContent = state.darkMode ? 'Escuro' : 'Claro';
}

function handleFilterChange() {
  state.linha = document.getElementById('filter-linha').value;
  state.faixa = document.getElementById('filter-faixa').value;
  const cfg = lineConfigs[state.linha];
  state.targetHeadway = Math.max(5, cfg.intervaloAtual - 4);
  render();
}

function navigateTo(tab, subView = null) {
  state.activeTab = tab;
  if (subView) state.demandaSubView = subView;
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.nav === tab);
  });
  render();
}

function openModal({ title, body, diffHtml, confirmLabel, onConfirm }) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').textContent = body;
  document.getElementById('modal-diff').innerHTML = diffHtml;
  const btn = document.getElementById('modal-confirm-btn');
  btn.textContent = confirmLabel;
  btn.onclick = () => { closeModal(); onConfirm(); };
  document.getElementById('confirm-modal').classList.add('open');
}

function closeModal() {
  document.getElementById('confirm-modal').classList.remove('open');
}

function renderFooter() {
  document.getElementById('footer-kpis').innerHTML = `
    <div><div class="fk-label">Pontualidade</div><div class="fk-val">${state.kpis.pontualidade}%</div></div>
    <div><div class="fk-label">Disponibilidade</div><div class="fk-val">${state.kpis.disponibilidade}%</div></div>
    <div><div class="fk-label">Prazo preventivo</div><div class="fk-val">${state.kpis.prazoPreventivo}%</div></div>
  `;

  const btn = document.getElementById('footer-primary-btn');
  btn.disabled = false;

  if (state.activeTab === 'demanda' && state.demandaSubView === 'raiox') {
    btn.textContent = 'Simular redistribuição de frota';
    btn.onclick = () => navigateTo('demanda', 'simulacao');
  } else if (state.activeTab === 'demanda' && state.demandaSubView === 'simulacao') {
    const cfg = lineConfigs[state.linha];
    const viavel = Math.ceil(cfg.voltaCompletaMin / state.targetHeadway) <= cfg.frotaDisponivel;
    btn.disabled = !viavel;
    btn.textContent = 'Enviar nova grade de horários ao CCO';
    btn.onclick = confirmSendGrade;
  } else if (state.activeTab === 'manutencao') {
    const sel = priorityQueue.find(p => p.id === state.selectedPriorityId) || priorityQueue[0];
    const estoqueOk = (sel.estoqueAtual >= sel.estoqueNecessario) || state.pecaSolicitada;
    const done = state.osAgendadas.includes(sel.id);
    btn.disabled = !estoqueOk || done;
    btn.textContent = done ? 'Manutenção agendada' : 'Agendar manutenção preventiva';
    btn.onclick = confirmScheduleOS;
  } else if (state.activeTab === 'metas') {
    btn.textContent = 'Ver Raio-X da operação';
    btn.onclick = () => navigateTo('demanda', 'raiox');
  } else if (state.activeTab === 'falhas') {
    btn.textContent = 'Priorizar manutenção preventiva';
    btn.onclick = () => navigateTo('manutencao');
  }
}

function render() {
  const container = document.getElementById('main-content');
  if (state.activeTab === 'demanda') {
    container.innerHTML = state.demandaSubView === 'raiox' ? renderRaioX() : renderSimulacao();
  } else if (state.activeTab === 'manutencao') {
    container.innerHTML = renderManutencao();
  } else if (state.activeTab === 'metas') {
    container.innerHTML = renderMetas();
  } else if (state.activeTab === 'falhas') {
    container.innerHTML = renderFalhas();
  }
  renderFooter();
}

render();
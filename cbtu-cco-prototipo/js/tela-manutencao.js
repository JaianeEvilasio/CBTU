function renderManutencao() {
  const sel = priorityQueue.find(p => p.id === state.selectedPriorityId) || priorityQueue[0];
  const scheduled = state.osAgendadas.includes(sel.id);
  const estoqueOk = (sel.estoqueAtual >= sel.estoqueNecessario) || state.pecaSolicitada;

  const listHtml = priorityQueue.map(item => {
    const isDone = state.osAgendadas.includes(item.id);
    return `
      <div class="prio-card ${item.id === sel.id ? 'selected' : ''}" onclick="selectPrio('${item.id}')">
        <div class="prio-head">
          <span>${item.rank}</span>
          <span class="badge ${isDone ? 'badge-gray' : item.riscoClass}">${isDone ? 'Concluído' : item.riscoLabel}</span>
        </div>
        <div class="prio-meta">${item.impacto}</div>
        <div class="prio-meta" style="margin-top:4px; font-size:12px;">${item.motivo}</div>
      </div>
    `;
  }).join('');

  return `
    <div class="screen-header">
      <div>
        <h1 class="screen-title">A frota e a via vão aguentar essa grade?</h1>
        <p class="screen-subtitle">Manutenção preventiva priorizada</p>
      </div>
    </div>

    <div class="maint-layout">
      <div class="card">
        <div class="card-title">Lista de criticidade</div>
        <div class="prio-list">${listHtml}</div>
      </div>

      <div class="card">
        <div class="card-title">Checklist de factibilidade · ${sel.rank}</div>
        <div class="check-list">
          <div class="check-item ${!estoqueOk ? 'alert' : ''}">
            <div>
              <strong>${estoqueOk ? 'Peças em estoque' : `${sel.pecaNome}: estoque ${sel.estoqueAtual}, necessário ${sel.estoqueNecessario}`}</strong>
            </div>
            ${!estoqueOk ? `<button class="btn-secondary" onclick="solicitarPeca()">Solicitar peça</button>` : `<span class="badge badge-green">OK</span>`}
          </div>

          <div class="check-item">
            <div><strong>Janela noturna disponível</strong> · ${sel.janela}</div>
            <span class="badge badge-green">OK</span>
          </div>

          <div class="check-item">
            <div><strong>Equipe alocada</strong> · ${sel.equipe}</div>
            <span class="badge badge-green">OK</span>
          </div>
        </div>
      </div>
    </div>
  `;
}

function selectPrio(id) {
  state.selectedPriorityId = id;
  render();
}

function solicitarPeca() {
  state.pecaSolicitada = true;
  showToast('Solicitação de peça registrada no almoxarifado.');
  render();
}

function confirmScheduleOS() {
  const sel = priorityQueue.find(p => p.id === state.selectedPriorityId) || priorityQueue[0];
  openModal({
    title: 'Agendar manutenção preventiva?',
    body: `Ordem de serviço para ${sel.rank}.`,
    diffHtml: `Janela: <strong>${sel.janela}</strong><br>Equipe: <strong>${sel.equipe}</strong>`,
    confirmLabel: 'Confirmar agendamento',
    onConfirm: () => {
      if (!state.osAgendadas.includes(sel.id)) state.osAgendadas.push(sel.id);
      state.kpis.disponibilidade = 93;
      state.kpis.prazoPreventivo = 94;
      showToast('Ordem de serviço gerada com sucesso.');
      render();
    }
  });
}
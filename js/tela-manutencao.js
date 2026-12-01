function isItemReady(item) {
  const pecaOk = item.pecaResolvida || item.estoqueAtual >= item.estoqueNecessario;
  return pecaOk && item.janelaOk && item.equipeOk;
}

function renderManutencao() {
  const sel = priorityQueue.find(p => p.id === state.selectedPriorityId) || priorityQueue[0];
  const pecaOk = sel.pecaResolvida || sel.estoqueAtual >= sel.estoqueNecessario;

  const listHtml = priorityQueue.map(item => {
    const isDone = state.osAgendadas.includes(item.id);
    const hasPending = !isItemReady(item) && !isDone;
    return `
      <div class="prio-card ${item.id === sel.id ? 'selected' : ''}" onclick="selectPrio('${item.id}')">
        <div class="prio-head">
          <span>${item.rank}</span>
          <span class="badge ${isDone ? 'badge-gray' : (hasPending ? 'badge-red' : item.riscoClass)}">
            ${isDone ? 'Concluído' : (hasPending ? 'Falta recurso' : item.riscoLabel)}
          </span>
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
      <button class="btn-secondary" onclick="openAddManutencaoModal()">+ Nova manutenção</button>
    </div>

    <div class="maint-layout">
      <div class="card">
        <div class="card-header-flex">
          <span class="card-title">Lista de criticidade (${priorityQueue.length})</span>
        </div>
        <div class="prio-list">${listHtml}</div>
      </div>

      <div class="card">
        <div class="card-header-flex">
          <span class="card-title">O que precisa para executar · ${sel.rank}</span>
          <span class="badge ${isItemReady(sel) ? 'badge-green' : 'badge-red'}">
            ${isItemReady(sel) ? 'Pronto' : 'Bloqueado'}
          </span>
        </div>

        <div class="check-list">
          <!-- Peças / Material -->
          <div class="check-item ${!pecaOk ? 'alert' : ''}">
            <div>
              <strong>
                ${pecaOk
                  ? `${sel.pecaNome} (${sel.estoqueNecessario} un. garantidas)`
                  : `Falta peça: ${sel.pecaNome} (estoque ${sel.estoqueAtual}, necessário ${sel.estoqueNecessario})`}
              </strong>
            </div>
            ${!pecaOk
              ? `<button class="btn-secondary" onclick="resolverPendencia('${sel.id}', 'peca')">Solicitar peça</button>`
              : `<span class="badge badge-green">OK</span>`}
          </div>

          <!-- Janela noturna -->
          <div class="check-item ${!sel.janelaOk ? 'alert' : ''}">
            <div>
              <strong>
                ${sel.janelaOk
                  ? `Janela noturna disponível · ${sel.janela}`
                  : `Falta janela noturna · ${sel.janela}`}
              </strong>
            </div>
            ${!sel.janelaOk
              ? `<button class="btn-secondary" onclick="resolverPendencia('${sel.id}', 'janela')">Reservar janela</button>`
              : `<span class="badge badge-green">OK</span>`}
          </div>

          <!-- Equipe -->
          <div class="check-item ${!sel.equipeOk ? 'alert' : ''}">
            <div>
              <strong>
                ${sel.equipeOk
                  ? `Equipe alocada · ${sel.equipe}`
                  : `Falta equipe · ${sel.equipe}`}
              </strong>
            </div>
            ${!sel.equipeOk
              ? `<button class="btn-secondary" onclick="resolverPendencia('${sel.id}', 'equipe')">Alocar equipe</button>`
              : `<span class="badge badge-green">OK</span>`}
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

function resolverPendencia(id, tipo) {
  const item = priorityQueue.find(p => p.id === id);
  if (!item) return;
  if (tipo === 'peca') {
    item.pecaResolvida = true;
    showToast(`Solicitação de ${item.pecaNome} registrada.`);
  } else if (tipo === 'janela') {
    item.janelaOk = true;
    showToast('Janela noturna reservada no CCO.');
  } else if (tipo === 'equipe') {
    item.equipeOk = true;
    showToast('Equipe técnica alocada para o turno.');
  }
  render();
}

function openAddManutencaoModal() {
  openModal({
    title: 'Adicionar manutenção preventiva',
    body: 'Cadastre o item na fila e informe se falta algum recurso antes do agendamento.',
    dynamicHtml: `
      <div class="form-group">
        <label class="form-label">Equipamento / Trecho</label>
        <input id="new-maint-nome" class="form-input" placeholder="Ex: Pantógrafo · Metrô 04" />
      </div>
      <div class="form-group">
        <label class="form-label">Motivo / Impacto</label>
        <input id="new-maint-impacto" class="form-input" placeholder="Ex: Desgaste acima de 80% · 6 mil passageiros" />
      </div>
      <div class="form-row-2">
        <div class="form-group">
          <label class="form-label">Peça necessária</label>
          <input id="new-maint-peca" class="form-input" placeholder="Ex: Sapata de grafite" />
        </div>
        <div class="form-group">
          <label class="form-label">Situação do recurso</label>
          <select id="new-maint-status" class="form-select">
            <option value="ok">Tudo disponível</option>
            <option value="falta-peca">Falta peça no estoque</option>
            <option value="falta-janela">Falta janela noturna</option>
            <option value="falta-equipe">Falta equipe alocada</option>
          </select>
        </div>
      </div>
    `,
    confirmLabel: 'Adicionar à fila',
    onConfirm: () => {
      const nome = document.getElementById('new-maint-nome').value.trim();
      if (!nome) return;
      const impacto = document.getElementById('new-maint-impacto').value.trim() || 'Inspeção preventiva programada';
      const peca = document.getElementById('new-maint-peca').value.trim() || 'Kit preventivo padrão';
      const status = document.getElementById('new-maint-status').value;

      const newId = 'maint-' + Date.now();
      const pos = priorityQueue.length + 1;

      priorityQueue.push({
        id: newId,
        rank: `${pos}º ${nome}`,
        riscoLabel: status === 'ok' ? 'Atenção' : 'Pendência',
        riscoClass: status === 'ok' ? 'badge-amber' : 'badge-red',
        impacto,
        motivo: 'Adicionado manualmente pelo gestor de manutenção.',
        janela: status === 'falta-janela' ? 'Aguardando janela' : 'Hoje · 01h00 às 03h30',
        janelaOk: status !== 'falta-janela',
        equipe: status === 'falta-equipe' ? 'Sem equipe definida' : 'Equipe Manutenção A',
        equipeOk: status !== 'falta-equipe',
        pecaNome: peca,
        estoqueAtual: status === 'falta-peca' ? 0 : 4,
        estoqueNecessario: 2,
        pecaResolvida: status !== 'falta-peca'
      });

      state.selectedPriorityId = newId;
      showToast('Manutenção adicionada à fila.');
      render();
    }
  });
}

function confirmScheduleOS() {
  const sel = priorityQueue.find(p => p.id === state.selectedPriorityId) || priorityQueue[0];
  openModal({
    title: 'Agendar manutenção preventiva?',
    body: `Ordem de serviço para ${sel.rank}.`,
    dynamicHtml: `<div class="diff-box">Janela: <strong>${sel.janela}</strong><br>Equipe: <strong>${sel.equipe}</strong></div>`,
    confirmLabel: 'Confirmar agendamento',
    onConfirm: () => {
      if (!state.osAgendadas.includes(sel.id)) state.osAgendadas.push(sel.id);
      state.kpis.disponibilidade = Math.min(98, state.kpis.disponibilidade + 7);
      state.kpis.prazoPreventivo = Math.min(98, state.kpis.prazoPreventivo + 12);
      showToast('Ordem de serviço gerada com sucesso.');
      render();
    }
  });
}
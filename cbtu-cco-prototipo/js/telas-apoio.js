function renderMetas() {
  return `
    <div class="screen-header">
      <div>
        <h1 class="screen-title">Metas de desempenho</h1>
        <p class="screen-subtitle">Placar operacional consolidado</p>
      </div>
    </div>

    <div class="kpi-grid-4">
      <div class="kpi-box">
        <div class="stat-label">Disponibilidade da frota</div>
        <div class="kpi-big">${state.kpis.disponibilidade}%</div>
        <span class="badge ${state.kpis.disponibilidade >= 90 ? 'badge-green' : 'badge-amber'}">Meta 90%</span>
      </div>

      <div class="kpi-box">
        <div class="stat-label">Pontualidade</div>
        <div class="kpi-big">${state.kpis.pontualidade}%</div>
        <span class="badge ${state.kpis.pontualidade >= 90 ? 'badge-green' : 'badge-amber'}">Meta 90%</span>
      </div>

      <div class="kpi-box">
        <div class="stat-label">Manutenção no prazo</div>
        <div class="kpi-big">${state.kpis.prazoPreventivo}%</div>
        <span class="badge ${state.kpis.prazoPreventivo >= 90 ? 'badge-green' : 'badge-amber'}">Meta 90%</span>
      </div>

      <div class="kpi-box">
        <div class="stat-label">Satisfação</div>
        <div class="kpi-big">${state.kpis.satisfacao}%</div>
        <span class="badge ${state.kpis.satisfacao >= 80 ? 'badge-green' : 'badge-red'}">Meta 80%</span>
      </div>
    </div>
  `;
}

function renderFalhas() {
  const rows = falhasPadroes.map(f => `
    <tr>
      <td><strong>${f.padrao}</strong></td>
      <td>${f.local}</td>
      <td>${f.recorrencia}</td>
      <td><span class="badge ${f.badgeClass}">${f.destino}</span></td>
    </tr>
  `).join('');

  return `
    <div class="screen-header">
      <div>
        <h1 class="screen-title">Falhas</h1>
        <p class="screen-subtitle">Padrões identificados que alimentam a manutenção</p>
      </div>
    </div>

    <div class="card">
      <table class="clean-table">
        <thead>
          <tr>
            <th>Padrão identificado</th>
            <th>Local</th>
            <th>Recorrência</th>
            <th>Priorização</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}
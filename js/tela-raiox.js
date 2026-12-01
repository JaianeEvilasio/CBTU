function renderRaioX() {
  const cfg = lineConfigs[state.linha];
  const hours = getComputedHours();
  const maxVal = Math.max(...hours.map(h => Math.max(h.entradas, h.capacidade))) * 1.15;

  const criticalHours = hours.filter(h => h.lotacao > 110);
  const worst = criticalHours.sort((a, b) => b.lotacao - a.lotacao)[0];

  const navDot = document.getElementById('nav-dot-demanda');
  if (navDot) navDot.className = worst ? 'nav-dot' : 'nav-dot ok';

  // Posição da linha tracejada de capacidade do horário de pico
  const refCap = hours[1].capacidade;
  const capBottomPct = Math.round((refCap / maxVal) * 100);

  const colsHtml = hours.map(h => {
    const heightPct = Math.min(100, Math.round((h.entradas / maxVal) * 100));
    const isCritical = h.lotacao > 110;
    return `
      <div class="v-col ${isCritical ? 'critical' : ''}"
           onclick="selectHour('${h.faixa}')"
           onmousemove="showBarTooltip(event, '${h.faixa}', ${h.entradas}, ${h.capacidade}, ${h.lotacao}, '${h.estacaoCheia}')"
           onmouseleave="hideBarTooltip()">
        <div class="v-bar-pct">${h.lotacao}%</div>
        <div class="v-bar" style="height: ${heightPct}%"></div>
      </div>
    `;
  }).join('');

  const labelsHtml = hours.map(h => `
    <div class="v-label-box">
      <div class="v-hour">${h.label}</div>
      <div class="v-freq">${h.trensHoraEfetivo} metrôs/h</div>
    </div>
  `).join('');

  const alertHtml = worst ? `
    <div class="alert-card">
      <div>
        <div class="alert-label">Ponto crítico</div>
        <div class="alert-main">${cfg.nome} (${worst.faixa})</div>
        <div class="alert-sub">Lotação ${worst.lotacao}% · Intervalo atual: ${Math.round(60 / worst.trensHoraEfetivo)} min</div>
      </div>
      <button class="btn-primary" style="width: 100%;" onclick="navigateTo('demanda', 'simulacao')">
        Simular redistribuição de frota
      </button>
    </div>
  ` : `
    <div class="alert-card ok">
      <div>
        <div class="alert-label">Operação normal</div>
        <div class="alert-main">Nenhum ponto crítico agora</div>
        <div class="alert-sub">Lotação dentro da capacidade em todos os horários</div>
      </div>
      <button class="btn-primary" style="width: 100%;" onclick="navigateTo('manutencao')">
        Verificar manutenção preventiva
      </button>
    </div>
  `;

  return `
    <div class="screen-header">
      <div>
        <h1 class="screen-title">Onde e quando falta trem?</h1>
        <p class="screen-subtitle">Raio-X da operação · Entradas nas catracas por faixa horária</p>
      </div>
      ${state.gradeEnviada ? `<span class="badge badge-green">Grade enviada às ${state.gradeEnviadaHora}</span>` : ''}
    </div>

    <div class="raiox-layout">
      <div class="card">
        <div class="chart-top-bar">
          <span class="card-title">Entradas nas catracas × Capacidade</span>
          <div class="chart-legend">
            <span><i class="legend-dot" style="background: var(--bar-gray)"></i>Normal</span>
            <span><i class="legend-dot" style="background: var(--brand-blue)"></i>Acima de 110%</span>
          </div>
        </div>

        <div class="v-chart-area">
          <div class="capacity-dashed-line" style="bottom: ${capBottomPct}%">
            <span class="capacity-tag">Capacidade instalada</span>
          </div>
          ${colsHtml}
        </div>
        <div class="v-col-footer">${labelsHtml}</div>
      </div>

      ${alertHtml}
    </div>
  `;
}

function selectHour(faixa) {
  state.faixa = faixa;
  document.getElementById('filter-faixa').value = faixa;
  render();
}

function showBarTooltip(e, faixa, entradas, capacidade, lotacao, estacaoCheia) {
  const tip = document.getElementById('chart-tooltip');
  tip.innerHTML = `
    <strong>${faixa}</strong> · Lotação <strong>${lotacao}%</strong><br>
    Demanda: ${entradas.toLocaleString('pt-BR')} · Capacidade: ${capacidade.toLocaleString('pt-BR')}<br>
    Estação mais cheia: ${estacaoCheia}
  `;
  tip.style.display = 'block';
  tip.style.left = `${e.clientX + 12}px`;
  tip.style.top = `${e.clientY - 20}px`;
}

function hideBarTooltip() {
  document.getElementById('chart-tooltip').style.display = 'none';
}
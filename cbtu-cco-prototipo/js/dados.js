const state = {
  activeTab: 'demanda',
  demandaSubView: 'raiox',
  linha: 'sul',
  faixa: '07h-08h',
  darkMode: false,

  targetHeadway: 6,
  gradeEnviada: false,
  gradeEnviadaHora: null,

  selectedPriorityId: 'rede-aerea-sul',
  pecaSolicitada: false,
  osAgendadas: [],

  kpis: {
    disponibilidade: 86,
    pontualidade: 88,
    prazoPreventivo: 82,
    satisfacao: 74
  }
};

const lineConfigs = {
  sul: {
    nome: 'Linha Sul',
    frotaTotal: 14,
    frotaDisponivel: 12,
    voltaCompletaMin: 60,
    capacidadePorTrem: 1000,
    intervaloAtual: 10,
    horas: [
      { faixa: '06h-07h', label: '06h', entradas: 5400, trensHora: 6, estacaoCheia: 'Cajueiro Seco' },
      { faixa: '07h-08h', label: '07h', entradas: 8100, trensHora: 6, estacaoCheia: 'Joana Bezerra' },
      { faixa: '08h-09h', label: '08h', entradas: 6300, trensHora: 6, estacaoCheia: 'Central' },
      { faixa: '09h-10h', label: '09h', entradas: 4200, trensHora: 5, estacaoCheia: 'Aeroporto' },
      { faixa: '12h-13h', label: '12h', entradas: 3900, trensHora: 5, estacaoCheia: 'Central' },
      { faixa: '17h-18h', label: '17h', entradas: 6400, trensHora: 6, estacaoCheia: 'Central' },
      { faixa: '18h-19h', label: '18h', entradas: 5800, trensHora: 6, estacaoCheia: 'Joana Bezerra' }
    ]
  },
  centro: {
    nome: 'Linha Centro',
    frotaTotal: 18,
    frotaDisponivel: 16,
    voltaCompletaMin: 64,
    capacidadePorTrem: 1050,
    intervaloAtual: 8,
    horas: [
      { faixa: '06h-07h', label: '06h', entradas: 6200, trensHora: 7, estacaoCheia: 'Camaragibe' },
      { faixa: '07h-08h', label: '07h', entradas: 8600, trensHora: 7, estacaoCheia: 'Joana Bezerra' },
      { faixa: '08h-09h', label: '08h', entradas: 7000, trensHora: 7, estacaoCheia: 'Central' },
      { faixa: '09h-10h', label: '09h', entradas: 4800, trensHora: 6, estacaoCheia: 'Afogados' },
      { faixa: '12h-13h', label: '12h', entradas: 4500, trensHora: 6, estacaoCheia: 'Central' },
      { faixa: '17h-18h', label: '17h', entradas: 7200, trensHora: 7, estacaoCheia: 'Central' },
      { faixa: '18h-19h', label: '18h', entradas: 6500, trensHora: 7, estacaoCheia: 'Jaboatão' }
    ]
  },
  diesel: {
    nome: 'Linha Diesel',
    frotaTotal: 8,
    frotaDisponivel: 7,
    voltaCompletaMin: 80,
    capacidadePorTrem: 600,
    intervaloAtual: 20,
    horas: [
      { faixa: '06h-07h', label: '06h', entradas: 1500, trensHora: 3, estacaoCheia: 'Cabo' },
      { faixa: '07h-08h', label: '07h', entradas: 2150, trensHora: 3, estacaoCheia: 'Cajueiro Seco' },
      { faixa: '08h-09h', label: '08h', entradas: 1620, trensHora: 3, estacaoCheia: 'Curado' },
      { faixa: '09h-10h', label: '09h', entradas: 1100, trensHora: 2, estacaoCheia: 'Cabo' },
      { faixa: '12h-13h', label: '12h', entradas: 1050, trensHora: 2, estacaoCheia: 'Cajueiro Seco' },
      { faixa: '17h-18h', label: '17h', entradas: 1700, trensHora: 3, estacaoCheia: 'Cajueiro Seco' },
      { faixa: '18h-19h', label: '18h', entradas: 1540, trensHora: 3, estacaoCheia: 'Cabo' }
    ]
  }
};

const priorityQueue = [
  {
    id: 'rede-aerea-sul',
    rank: '1º Rede aérea · Setor Sul',
    riscoLabel: 'Crítico',
    riscoClass: 'badge-red',
    impacto: '4 falhas em 30 dias · 12 mil passageiros afetados',
    motivo: 'Padrão de Falhas: aquecimento de isoladores no pico.',
    janela: 'Hoje · 00h30 às 04h00',
    equipe: 'Equipe Rede Aérea B',
    pecaNome: 'Isolador de rede aérea',
    estoqueAtual: 2,
    estoqueNecessario: 6
  },
  {
    id: 'tracao-metro-08',
    rank: '2º Tração · Metrô 08',
    riscoLabel: 'Vence em 3 dias',
    riscoClass: 'badge-amber',
    impacto: '11.800 km rodados (limite 12.000 km)',
    motivo: 'Necessário para garantir 12 trens disponíveis no pico.',
    janela: 'Amanhã · 00h30 às 04h00',
    equipe: 'Equipe Tração A',
    pecaNome: 'Escova de tração',
    estoqueAtual: 16,
    estoqueNecessario: 8
  },
  {
    id: 'sinalizacao-jb',
    rank: '3º Circuito de via · Joana Bezerra',
    riscoLabel: 'No prazo',
    riscoClass: 'badge-green',
    impacto: '1 falha em 30 dias · 3 mil passageiros',
    motivo: 'Ponto de cruzamento essencial para intervalo de 6 min.',
    janela: 'Quinta · 01h00 às 03h30',
    equipe: 'Equipe Sinalização C',
    pecaNome: 'Relé vital de via',
    estoqueAtual: 4,
    estoqueNecessario: 2
  }
];

const falhasPadroes = [
  {
    padrao: 'Aquecimento de isoladores na rede aérea no pico',
    local: 'Linha Sul · Setor Sul',
    recorrencia: '4 falhas em 30 dias',
    destino: '1º na fila de Manutenção',
    badgeClass: 'badge-red'
  },
  {
    padrao: 'Ciclo preventivo de tração próximo do limite',
    local: 'Frota Elétrica · Metrô 08',
    recorrencia: 'Vence em 3 dias',
    destino: '2º na fila de Manutenção',
    badgeClass: 'badge-amber'
  },
  {
    padrao: 'Retenção pontual em chave de mudança (AMV)',
    local: 'Estação Joana Bezerra',
    recorrencia: '1 falha em 30 dias',
    destino: '3º na fila de Manutenção',
    badgeClass: 'badge-green'
  }
];
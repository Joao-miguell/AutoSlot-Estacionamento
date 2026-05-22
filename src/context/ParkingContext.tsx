import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useAuth } from '../hooks/useAuth';

export type SpotStatus = 'Livre' | 'Reservada' | 'Ocupada' | 'Expirada' | 'Inativa';
export type TipoVaga = 'Normal' | 'PCD' | 'Idoso' | 'Moto';

export type ParkingSpot = {
  id: number;
  codigo: string;
  status: SpotStatus;
  tipo: TipoVaga;
  posX?: number;
  posY?: number;
  placa?: string;
  cliente?: string;
  modelo?: string;
  entrada?: string;
  saidaPrevista?: string;
  operador?: string;
};

export type HistoryItem = {
  id: string;
  placa: string;
  cliente: string;
  tempoMinutos: number;
  valor: number;
  pagamento: 'Dinheiro' | 'PIX' | 'Cartão';
  operador: string;
  data: string;
  vaga?: string;
};

export type AuditoriaItem = {
  id: string;
  data: string;
  usuario: string;
  perfil: 'ADMIN' | 'FUNCIONARIO';
  acao: string;
  recurso: string;
  detalhe?: string;
};

export type TarifaItem = {
  id: string;
  valorHora: number;
  toleranciaMinutos: number;
  ativa: boolean;
  criadoEm: string;
  criadoPor: string;
};

type Settings = {
  valorHora: number;
  toleranciaMinutos: number;
};

type NewReservation = {
  cliente: string;
  placa: string;
  modelo: string;
  entrada: string;
  saidaPrevista: string;
  vagaId: number;
};

type ParkingContextData = {
  vagas: ParkingSpot[];
  historico: HistoryItem[];
  auditoria: AuditoriaItem[];
  historicoTarifas: TarifaItem[];
  configuracoes: Settings;
  metricas: {
    livres: number;
    ocupadas: number;
    reservadas: number;
    faturamento: number;
    ticketMedio: number;
    ocupacao: number;
  };
  reservar: (dados: NewReservation) => void;
  marcarChegada: (vagaId: number) => void;
  cancelarReserva: (vagaId: number) => void;
  cancelarReservaExpirada: (vagaId: number) => void;
  finalizarPagamento: (vagaId: number, pagamento: HistoryItem['pagamento']) => void;
  adicionarVaga: (tipo?: TipoVaga) => void;
  editarVaga: (vagaId: number, codigo: string, tipo?: TipoVaga) => void;
  inativarVaga: (vagaId: number) => void;
  reativarVaga: (vagaId: number) => void;
  excluirVaga: (vagaId: number) => void;
  salvarConfiguracoes: (settings: Settings) => void;
  calcularValor: (entrada?: string, saida?: string) => number;
  calcularTempo: (entrada?: string, saida?: string) => number;
};

const ParkingContext = createContext<ParkingContextData>({} as ParkingContextData);

const uid = () => Math.random().toString(36).slice(2, 10);

const agoraMenos = (minutos: number) => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - minutos);
  return d.toISOString();
};

const agoraMais = (minutos: number) => {
  const d = new Date();
  d.setMinutes(d.getMinutes() + minutos);
  return d.toISOString();
};

const hojeAs = (hora: number, minuto: number) => {
  const d = new Date();
  d.setHours(hora, minuto, 0, 0);
  return d.toISOString();
};

const vagasIniciais: ParkingSpot[] = [
  { id: 1, codigo: 'A01', status: 'Livre', tipo: 'Normal', posX: 0, posY: 0 },
  { id: 2, codigo: 'A02', status: 'Reservada', tipo: 'Normal', posX: 1, posY: 0, cliente: 'Carlos Lima', placa: 'AXD-1234', modelo: 'HB20', entrada: agoraMenos(18), saidaPrevista: agoraMais(42), operador: 'Ana Operadora' },
  { id: 3, codigo: 'A03', status: 'Ocupada', tipo: 'Normal', posX: 2, posY: 0, cliente: 'Marina Souza', placa: 'CPF-9087', modelo: 'Corolla', entrada: agoraMenos(148), saidaPrevista: agoraMenos(28), operador: 'Carlos Admin' },
  { id: 4, codigo: 'A04', status: 'Expirada', tipo: 'PCD', posX: 3, posY: 0, cliente: 'Bruno Rocha', placa: 'BRA-2026', modelo: 'Gol', entrada: agoraMenos(112), saidaPrevista: agoraMenos(20), operador: 'Ana Operadora' },
  { id: 5, codigo: 'B01', status: 'Livre', tipo: 'Normal', posX: 0, posY: 1 },
  { id: 6, codigo: 'B02', status: 'Ocupada', tipo: 'Moto', posX: 1, posY: 1, cliente: 'Patrícia Dias', placa: 'PKL-4065', modelo: 'Onix', entrada: agoraMenos(45), saidaPrevista: agoraMais(35), operador: 'Ana Operadora' },
  { id: 7, codigo: 'B03', status: 'Reservada', tipo: 'Idoso', posX: 2, posY: 1, cliente: 'Eduardo Ferreira', placa: 'KWE-1102', modelo: 'Sandero', entrada: agoraMenos(50), saidaPrevista: agoraMais(85), operador: 'Carlos Admin' },
  { id: 8, codigo: 'B04', status: 'Livre', tipo: 'Normal', posX: 3, posY: 1 },
];

const historicoInicial: HistoryItem[] = [
  { id: uid(), placa: 'ZZZ-0001', cliente: 'Lucas Nunes', tempoMinutos: 95, valor: 24, pagamento: 'PIX', operador: 'Carlos Admin', data: hojeAs(8, 12), vaga: 'A01' },
  { id: uid(), placa: 'AAA-9090', cliente: 'Ricardo Melo', tempoMinutos: 60, valor: 12, pagamento: 'Cartão', operador: 'Ana Operadora', data: hojeAs(9, 40), vaga: 'B02' },
  { id: uid(), placa: 'BBB-7788', cliente: 'Paula Dias', tempoMinutos: 150, valor: 36, pagamento: 'Dinheiro', operador: 'Ana Operadora', data: hojeAs(11, 15), vaga: 'A03' },
];

const auditoriaInicial: AuditoriaItem[] = [
  { id: uid(), data: hojeAs(8, 0), usuario: 'Carlos Admin', perfil: 'ADMIN', acao: 'LOGIN', recurso: 'Sistema', detalhe: 'Acesso ao painel administrativo' },
  { id: uid(), data: hojeAs(8, 12), usuario: 'Carlos Admin', perfil: 'ADMIN', acao: 'CHECKOUT', recurso: 'Vaga A01', detalhe: 'Placa ZZZ-0001 — R$ 24,00 via PIX' },
  { id: uid(), data: hojeAs(9, 0), usuario: 'Ana Operadora', perfil: 'FUNCIONARIO', acao: 'LOGIN', recurso: 'Sistema', detalhe: 'Acesso ao painel' },
  { id: uid(), data: hojeAs(9, 40), usuario: 'Ana Operadora', perfil: 'FUNCIONARIO', acao: 'CHECKOUT', recurso: 'Vaga B02', detalhe: 'Placa AAA-9090 — R$ 12,00 via Cartão' },
  { id: uid(), data: hojeAs(11, 15), usuario: 'Ana Operadora', perfil: 'FUNCIONARIO', acao: 'CHECKOUT', recurso: 'Vaga A03', detalhe: 'Placa BBB-7788 — R$ 36,00 em Dinheiro' },
  { id: uid(), data: agoraMenos(50), usuario: 'Carlos Admin', perfil: 'ADMIN', acao: 'RESERVA', recurso: 'Vaga B03', detalhe: 'Cliente Eduardo Ferreira — KWE-1102' },
  { id: uid(), data: agoraMenos(18), usuario: 'Ana Operadora', perfil: 'FUNCIONARIO', acao: 'RESERVA', recurso: 'Vaga A02', detalhe: 'Cliente Carlos Lima — AXD-1234' },
];

const historicoTarifasInicial: TarifaItem[] = [
  { id: uid(), valorHora: 8, toleranciaMinutos: 5, ativa: false, criadoEm: hojeAs(6, 0), criadoPor: 'Carlos Admin' },
  { id: uid(), valorHora: 12, toleranciaMinutos: 10, ativa: true, criadoEm: hojeAs(7, 30), criadoPor: 'Carlos Admin' },
];

export function ParkingProvider({ children }: { children: React.ReactNode }) {
  const { usuario } = useAuth();
  const [vagas, setVagas] = useState<ParkingSpot[]>(vagasIniciais);
  const [historico, setHistorico] = useState<HistoryItem[]>(historicoInicial);
  const [auditoria, setAuditoria] = useState<AuditoriaItem[]>(auditoriaInicial);
  const [historicoTarifas, setHistoricoTarifas] = useState<TarifaItem[]>(historicoTarifasInicial);
  const [configuracoes, setConfiguracoes] = useState<Settings>({ valorHora: 12, toleranciaMinutos: 10 });

  const logAuditoria = useCallback((acao: string, recurso: string, detalhe?: string) => {
    if (!usuario) return;
    const item: AuditoriaItem = {
      id: uid(),
      data: new Date().toISOString(),
      usuario: usuario.nome,
      perfil: usuario.perfil,
      acao,
      recurso,
      detalhe,
    };
    setAuditoria(atual => [item, ...atual]);
  }, [usuario]);

  const calcularTempo = (entrada?: string, saida = new Date().toISOString()) => {
    if (!entrada) return 0;
    return Math.max(0, Math.round((new Date(saida).getTime() - new Date(entrada).getTime()) / 60000));
  };

  const calcularValor = (entrada?: string, saida = new Date().toISOString()) => {
    const minutos = calcularTempo(entrada, saida);
    const cobravel = Math.max(0, minutos - configuracoes.toleranciaMinutos);
    return Math.ceil(cobravel / 60) * configuracoes.valorHora;
  };

  const metricas = useMemo(() => {
    const faturamento = historico.reduce((total, item) => total + item.valor, 0);
    const ativas = vagas.filter(v => v.status !== 'Inativa');
    const ocupadas = vagas.filter(v => v.status === 'Ocupada').length;
    const livres = vagas.filter(v => v.status === 'Livre').length;
    const reservadas = vagas.filter(v => v.status === 'Reservada').length;
    return {
      livres,
      ocupadas,
      reservadas,
      faturamento,
      ticketMedio: historico.length ? faturamento / historico.length : 0,
      ocupacao: ativas.length ? Math.round((ocupadas / ativas.length) * 100) : 0,
    };
  }, [historico, vagas]);

  const reservar = (dados: NewReservation) => {
    const vaga = vagas.find(v => v.id === dados.vagaId);
    setVagas(atual => atual.map(v => v.id === dados.vagaId ? {
      ...v,
      status: 'Reservada',
      cliente: dados.cliente || 'Cliente não informado',
      placa: dados.placa.toUpperCase(),
      modelo: dados.modelo || '-',
      entrada: new Date(dados.entrada).toISOString(),
      saidaPrevista: new Date(dados.saidaPrevista).toISOString(),
      operador: usuario?.nome ?? 'Operador',
    } : v));
    logAuditoria('RESERVA', `Vaga ${vaga?.codigo ?? dados.vagaId}`, `Cliente ${dados.cliente} — ${dados.placa.toUpperCase()}`);
  };

  const marcarChegada = (vagaId: number) => {
    const vaga = vagas.find(v => v.id === vagaId);
    setVagas(atual => atual.map(v => v.id === vagaId ? { ...v, status: 'Ocupada', entrada: new Date().toISOString() } : v));
    logAuditoria('CHECK-IN', `Vaga ${vaga?.codigo ?? vagaId}`, `Placa ${vaga?.placa ?? '-'}`);
  };

  const limparVaga = (vaga: ParkingSpot): ParkingSpot => ({
    id: vaga.id, codigo: vaga.codigo, status: 'Livre', tipo: vaga.tipo, posX: vaga.posX, posY: vaga.posY
  });

  const cancelarReserva = (vagaId: number) => {
    const vaga = vagas.find(v => v.id === vagaId);
    setVagas(atual => atual.map(v => v.id === vagaId ? limparVaga(v) : v));
    logAuditoria('CANCELAMENTO', `Vaga ${vaga?.codigo ?? vagaId}`, `Reserva de ${vaga?.cliente ?? '-'} cancelada`);
  };

  const cancelarReservaExpirada = (vagaId: number) => {
    const vaga = vagas.find(v => v.id === vagaId);
    setVagas(atual => atual.map(v => v.id === vagaId ? limparVaga(v) : v));
    logAuditoria('CANCELAMENTO EXPIRADO', `Vaga ${vaga?.codigo ?? vagaId}`, `Reserva expirada de ${vaga?.cliente ?? '-'}`);
  };

  const finalizarPagamento = (vagaId: number, pagamento: HistoryItem['pagamento']) => {
    const saida = new Date().toISOString();
    const vaga = vagas.find(item => item.id === vagaId);
    if (!vaga) return;

    const novoItem: HistoryItem = {
      id: uid(),
      placa: vaga.placa ?? '-',
      cliente: vaga.cliente ?? '-',
      tempoMinutos: calcularTempo(vaga.entrada, saida),
      valor: calcularValor(vaga.entrada, saida),
      pagamento,
      operador: usuario?.nome ?? 'Operador',
      data: saida,
      vaga: vaga.codigo,
    };

    setHistorico(atual => [novoItem, ...atual]);
    setVagas(atual => atual.map(item => item.id === vagaId ? limparVaga(item) : item));
    logAuditoria('CHECK-OUT', `Vaga ${vaga.codigo}`, `Placa ${vaga.placa} — ${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(novoItem.valor)} via ${pagamento}`);
  };

  const adicionarVaga = (tipo: TipoVaga = 'Normal') => {
    setVagas(atual => {
      const proximoId = Math.max(...atual.map(v => v.id)) + 1;
      const letra = String.fromCharCode(65 + Math.floor((proximoId - 1) / 4));
      const num = ((proximoId - 1) % 4) + 1;
      const codigo = `${letra}${String(num).padStart(2, '0')}`;
      const novaVaga: ParkingSpot = { id: proximoId, codigo, status: 'Livre', tipo, posX: (proximoId - 1) % 4, posY: Math.floor((proximoId - 1) / 4) };
      logAuditoria('VAGA CRIADA', `Vaga ${codigo}`, `Tipo: ${tipo}`);
      return [...atual, novaVaga];
    });
  };

  const editarVaga = (vagaId: number, codigo: string, tipo?: TipoVaga) => {
    setVagas(atual => atual.map(v => v.id === vagaId ? { ...v, codigo: codigo.toUpperCase(), ...(tipo ? { tipo } : {}) } : v));
    logAuditoria('VAGA EDITADA', `Vaga ${codigo.toUpperCase()}`, tipo ? `Tipo alterado para ${tipo}` : undefined);
  };

  const inativarVaga = (vagaId: number) => {
    const vaga = vagas.find(v => v.id === vagaId);
    setVagas(atual => atual.map(v => v.id === vagaId ? { ...v, status: 'Inativa' } : v));
    logAuditoria('VAGA INATIVADA', `Vaga ${vaga?.codigo ?? vagaId}`);
  };

  const reativarVaga = (vagaId: number) => {
    const vaga = vagas.find(v => v.id === vagaId);
    setVagas(atual => atual.map(v => v.id === vagaId ? { ...v, status: 'Livre' } : v));
    logAuditoria('VAGA REATIVADA', `Vaga ${vaga?.codigo ?? vagaId}`);
  };

  const excluirVaga = (vagaId: number) => {
    const vaga = vagas.find(v => v.id === vagaId);
    setVagas(atual => atual.filter(v => v.id !== vagaId));
    logAuditoria('VAGA EXCLUÍDA', `Vaga ${vaga?.codigo ?? vagaId}`);
  };

  const salvarConfiguracoes = (settings: Settings) => {
    const nova: TarifaItem = {
      id: uid(),
      valorHora: settings.valorHora,
      toleranciaMinutos: settings.toleranciaMinutos,
      ativa: true,
      criadoEm: new Date().toISOString(),
      criadoPor: usuario?.nome ?? 'Sistema',
    };
    setHistoricoTarifas(atual => {
      const desativadas = atual.map(t => ({ ...t, ativa: false }));
      return [nova, ...desativadas];
    });
    setConfiguracoes(settings);
    logAuditoria('TARIFA ATUALIZADA', 'Configurações', `R$ ${settings.valorHora}/h — tolerância ${settings.toleranciaMinutos}min`);
  };

  return (
    <ParkingContext.Provider value={{
      vagas,
      historico,
      auditoria,
      historicoTarifas,
      configuracoes,
      metricas,
      reservar,
      marcarChegada,
      cancelarReserva,
      cancelarReservaExpirada,
      finalizarPagamento,
      adicionarVaga,
      editarVaga,
      inativarVaga,
      reativarVaga,
      excluirVaga,
      salvarConfiguracoes,
      calcularValor,
      calcularTempo,
    }}>
      {children}
    </ParkingContext.Provider>
  );
}

export function useParking() {
  return useContext(ParkingContext);
}

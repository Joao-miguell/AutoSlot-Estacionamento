import React, { useState } from 'react';
import { useParking, TipoVaga } from '../../context/ParkingContext';
import { dataHora, moeda } from '../../utils';

const tiposVaga: TipoVaga[] = ['Normal', 'PCD', 'Idoso', 'Moto'];

export default function Configuracoes() {
  const {
    vagas, configuracoes, historicoTarifas,
    adicionarVaga, editarVaga, inativarVaga, reativarVaga, excluirVaga,
    salvarConfiguracoes,
  } = useParking();

  const [valorHora, setValorHora] = useState(String(configuracoes.valorHora));
  const [tolerancia, setTolerancia] = useState(String(configuracoes.toleranciaMinutos));
  const [tarifaSalva, setTarifaSalva] = useState(false);

  const [editModal, setEditModal] = useState<{ id: number; codigo: string; tipo: TipoVaga } | null>(null);
  const [novaVagaTipo, setNovaVagaTipo] = useState<TipoVaga>('Normal');
  const [confirmExcluir, setConfirmExcluir] = useState<number | null>(null);

  const salvar = () => {
    salvarConfiguracoes({ valorHora: Number(valorHora) || 0, toleranciaMinutos: Number(tolerancia) || 0 });
    setTarifaSalva(true);
    setTimeout(() => setTarifaSalva(false), 2500);
  };

  const confirmarEditar = () => {
    if (!editModal) return;
    editarVaga(editModal.id, editModal.codigo, editModal.tipo);
    setEditModal(null);
  };

  const confirmarExcluir = () => {
    if (confirmExcluir === null) return;
    excluirVaga(confirmExcluir);
    setConfirmExcluir(null);
  };

  const statusBadge = (status: string) => {
    const cores: Record<string, string> = {
      Livre: 'var(--success)',
      Reservada: 'var(--warning)',
      Ocupada: 'var(--danger)',
      Expirada: 'var(--purple)',
      Inativa: 'var(--muted)',
    };
    return (
      <span style={{
        color: cores[status] ?? 'var(--muted)',
        fontWeight: 700, fontSize: 12,
        padding: '2px 8px', borderRadius: 99,
        background: `${cores[status] ?? 'var(--muted)'}18`,
      }}>
        {status}
      </span>
    );
  };

  return (
    <section>
      <div className="page-title card">
        <div>
          <h2>Configurações</h2>
          <p>Acesso exclusivo do administrador. Gerencie vagas e tarifas do sistema.</p>
        </div>
      </div>

      <div className="settings-grid" style={{ gridTemplateColumns: '1.4fr 0.6fr' }}>
        {/* ── Gestão de Vagas ─────────────────────────────────────── */}
        <section className="card settings-panel">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h3 style={{ margin: 0 }}>Gestão de Vagas</h3>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <select
                value={novaVagaTipo}
                onChange={e => setNovaVagaTipo(e.target.value as TipoVaga)}
                style={{ width: 120, padding: '6px 10px' }}
              >
                {tiposVaga.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
              <button className="btn btn-primary mini-action" onClick={() => adicionarVaga(novaVagaTipo)}>
                + Adicionar Vaga
              </button>
            </div>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Tipo</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {vagas.map(vaga => (
                  <tr key={vaga.id}>
                    <td><strong style={{ color: 'var(--text)', fontFamily: 'DM Mono, monospace' }}>{vaga.codigo}</strong></td>
                    <td>
                      <span style={{
                        fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 99,
                        background: 'var(--accent-sub)', color: 'var(--accent)',
                        letterSpacing: '0.04em', textTransform: 'uppercase',
                      }}>
                        {vaga.tipo}
                      </span>
                    </td>
                    <td>{statusBadge(vaga.status)}</td>
                    <td>
                      <button
                        className="btn btn-ghost mini"
                        onClick={() => setEditModal({ id: vaga.id, codigo: vaga.codigo, tipo: vaga.tipo })}
                        disabled={vaga.status === 'Ocupada' || vaga.status === 'Reservada'}
                      >
                        Editar
                      </button>
                      {vaga.status === 'Inativa' ? (
                        <button className="btn btn-ghost mini" style={{ color: 'var(--success)' }} onClick={() => reativarVaga(vaga.id)}>
                          Reativar
                        </button>
                      ) : (
                        <button
                          className="btn btn-ghost mini"
                          style={{ color: 'var(--warning)' }}
                          onClick={() => inativarVaga(vaga.id)}
                          disabled={vaga.status === 'Ocupada' || vaga.status === 'Reservada'}
                        >
                          Inativar
                        </button>
                      )}
                      <button
                        className="btn btn-danger mini"
                        onClick={() => setConfirmExcluir(vaga.id)}
                        disabled={vaga.status === 'Ocupada' || vaga.status === 'Reservada'}
                      >
                        Excluir
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* ── Tarifas ─────────────────────────────────────────────── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <section className="card settings-panel">
            <h3>Configuração de Tarifa</h3>
            <label className="field">
              <span>Valor da hora (R$)</span>
              <input value={valorHora} onChange={e => setValorHora(e.target.value)} type="number" min="0" step="0.01" />
            </label>
            <label className="field">
              <span>Minutos de tolerância</span>
              <input value={tolerancia} onChange={e => setTolerancia(e.target.value)} type="number" min="0" />
            </label>
            <button className="btn btn-primary" style={{ marginTop: 12, width: '100%' }} onClick={salvar}>
              {tarifaSalva ? '✓ Salvo!' : 'Salvar Tarifa'}
            </button>
          </section>

          <section className="card settings-panel">
            <h3 style={{ marginBottom: 14 }}>Histórico de Tarifas</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {historicoTarifas.map(t => (
                <div key={t.id} style={{
                  background: 'var(--panel-2)', border: `1px solid ${t.ativa ? 'rgba(249,115,22,0.3)' : 'var(--line)'}`,
                  borderRadius: 'var(--radius-sm)', padding: '10px 14px',
                  borderLeft: `3px solid ${t.ativa ? 'var(--accent)' : 'var(--line-strong)'}`,
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: 14 }}>{moeda(t.valorHora)}/h</strong>
                    {t.ativa && (
                      <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--accent)', background: 'var(--accent-sub)', padding: '2px 8px', borderRadius: 99 }}>
                        ATIVA
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
                    Tolerância: {t.toleranciaMinutos}min · {dataHora(t.criadoEm)}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--muted-2)', marginTop: 2 }}>
                    Por: {t.criadoPor}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Modal Editar Vaga */}
      {editModal && (
        <div className="modal-backdrop" onMouseDown={e => e.currentTarget === e.target && setEditModal(null)}>
          <section className="modal">
            <div className="modal-header">
              <h3>Editar Vaga</h3>
              <p>Altere o código e/ou tipo da vaga.</p>
            </div>
            <div className="modal-body">
              <div className="row row-2">
                <label className="field">
                  <span>Código da Vaga</span>
                  <input
                    value={editModal.codigo}
                    onChange={e => setEditModal({ ...editModal, codigo: e.target.value.toUpperCase() })}
                    placeholder="Ex.: A01"
                  />
                </label>
                <label className="field">
                  <span>Tipo</span>
                  <select value={editModal.tipo} onChange={e => setEditModal({ ...editModal, tipo: e.target.value as TipoVaga })}>
                    {tiposVaga.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </label>
              </div>
              <div className="modal-footer">
                <button className="btn btn-ghost" onClick={() => setEditModal(null)}>Cancelar</button>
                <button className="btn btn-primary" onClick={confirmarEditar}>Salvar Alterações</button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Modal Confirmar Exclusão */}
      {confirmExcluir !== null && (
        <div className="modal-backdrop" onMouseDown={e => e.currentTarget === e.target && setConfirmExcluir(null)}>
          <section className="modal" style={{ maxWidth: 420 }}>
            <div className="modal-header">
              <h3>Confirmar Exclusão</h3>
            </div>
            <div className="modal-body">
              <p style={{ color: 'var(--muted)', marginBottom: 20 }}>
                Tem certeza que deseja excluir permanentemente a vaga{' '}
                <strong style={{ color: 'var(--text)' }}>
                  {vagas.find(v => v.id === confirmExcluir)?.codigo}
                </strong>?
                Esta ação não pode ser desfeita.
              </p>
              <div className="modal-footer">
                <button className="btn btn-ghost" onClick={() => setConfirmExcluir(null)}>Cancelar</button>
                <button className="btn btn-danger" style={{ background: 'var(--danger)', color: '#fff' }} onClick={confirmarExcluir}>
                  Confirmar Exclusão
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}

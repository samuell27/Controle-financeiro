import React, { useState } from 'react';
import { Cloud, Download, Upload, Trash2, RotateCcw } from 'lucide-react';
import { hashPin } from '../../lib/security';
import { todayISO } from '../../lib/format';

const AUTOLOCK_OPTIONS = [
  { value: 0, label: 'Off' },
  { value: 2, label: '2 min' },
  { value: 5, label: '5 min' },
  { value: 15, label: '15 min' },
];

export function SettingsView({
  user,
  isCloudMode,
  settings,
  auditLogs,
  appointments,
  transactions,
  onUpdateSettings,
  onRestoreBackup,
  onLoadSampleData,
  onClearAllData,
  onSignOut,
}) {
  const [editingPin, setEditingPin] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [feedback, setFeedback] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  async function handleSavePin(e) {
    e.preventDefault();
    if (newPin.length < 4) {
      setFeedback('Digite um PIN numérico de 4 a 6 dígitos.');
      return;
    }
    const pinHash = await hashPin(newPin);
    onUpdateSettings({ pinHash }, 'Alteração de PIN de segurança', 'PIN atualizado com hash SHA-256');
    setNewPin('');
    setEditingPin(false);
    setFeedback('PIN salvo com segurança.');
  }

  function handleRemovePin() {
    onUpdateSettings({ pinHash: null }, 'PIN de segurança removido', 'Bloqueio por PIN desativado');
    setEditingPin(false);
    setFeedback('Bloqueio por PIN desativado.');
  }

  function handleExportJSON() {
    const payload = {
      version: '2.1.0',
      exportedAt: new Date().toISOString(),
      appointments,
      transactions,
      settings: { ...settings, pinHash: null },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `studio-unhas-backup-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback('Backup JSON exportado.');
  }

  function handleImportJSON(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        onRestoreBackup(parsed);
        setFeedback('Backup restaurado com sucesso.');
      } catch {
        setFeedback('Arquivo inválido. Selecione um JSON exportado pelo Studio Unhas.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
      {/* Coluna Esquerda: Conta, Segurança, Backup (Layout Stitch Desktop) */}
      <div className="flex flex-col gap-6">
        {/* 1. Conta e Sincronização */}
        <section aria-labelledby="sec-conta" className="flex flex-col gap-2">
          <h2
            id="sec-conta"
            className="text-[12px] font-semibold uppercase tracking-wider text-on-surface-variant px-1"
          >
            Conta e Sincronização
          </h2>
          <div className="rounded-lg bg-surface-container hairline-card p-5 shadow-sm flex items-center justify-between gap-3">
            <div className="min-w-0 flex flex-col gap-1.5">
              <p className="text-[16px] font-semibold text-on-surface truncate">
                {isCloudMode ? user?.email || 'Conta autenticada' : 'Modo Local (Navegador)'}
              </p>
              <div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-pago-container text-pago text-[12px] font-medium">
                  <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                  {isCloudMode ? 'Firestore ativo' : 'Salvo localmente'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="shrink-0 px-4 h-9 rounded-md bg-surface-low border border-outline text-on-surface text-[13px] font-semibold hover:bg-surface-high transition-colors"
            >
              Sair
            </button>
          </div>
        </section>

        {/* 2. Segurança e Privacidade */}
        <section aria-labelledby="sec-seguranca" className="flex flex-col gap-2">
          <h2
            id="sec-seguranca"
            className="text-[12px] font-semibold uppercase tracking-wider text-on-surface-variant px-1"
          >
            Segurança e Privacidade
          </h2>
          <div className="rounded-lg bg-surface-container hairline-card divide-y divide-outline shadow-sm">
            <div className="p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[16px] font-semibold text-on-surface">PIN de bloqueio</p>
                  <p className="text-[12px] font-medium text-on-surface-variant">
                    {settings.pinHash ? 'Ativo · Criptografia SHA-256' : 'Desativado'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingPin((v) => !v)}
                  className="px-4 h-9 rounded-md bg-framboesa-tint text-on-framboesa-tint text-[13px] font-semibold hover:opacity-90"
                >
                  {settings.pinHash ? 'Alterar PIN' : 'Criar PIN'}
                </button>
              </div>

              {editingPin && (
                <form onSubmit={handleSavePin} className="flex flex-wrap gap-2 pt-2">
                  <label htmlFor="pin-input" className="sr-only">
                    Novo PIN numérico
                  </label>
                  <input
                    id="pin-input"
                    type="password"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={6}
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="4 a 6 dígitos"
                    className="flex-1 min-w-[140px] h-10 px-3 rounded-md bg-surface-low border border-outline text-on-surface tabular-nums"
                  />
                  <button
                    type="submit"
                    className="h-10 px-4 rounded-md bg-primary text-on-primary text-[13px] font-semibold"
                  >
                    Salvar
                  </button>
                  {settings.pinHash && (
                    <button
                      type="button"
                      onClick={handleRemovePin}
                      className="h-10 px-3 rounded-md bg-atrasado-container text-atrasado text-[13px] font-semibold"
                    >
                      Remover
                    </button>
                  )}
                </form>
              )}
            </div>

            <div className="p-5 flex flex-col gap-3">
              <div>
                <p className="text-[16px] font-semibold text-on-surface">Auto-bloqueio por inatividade</p>
                <p className="text-[12px] font-medium text-on-surface-variant">
                  Bloqueia o caixa automaticamente quando o PIN estiver ativo
                </p>
              </div>
              <div
                role="radiogroup"
                aria-label="Tempo de auto-bloqueio"
                className="grid grid-cols-4 p-1 rounded-md bg-surface-high"
              >
                {AUTOLOCK_OPTIONS.map((opt) => {
                  const active = settings.autoLockMinutes === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() =>
                        onUpdateSettings(
                          { autoLockMinutes: opt.value },
                          'Auto-bloqueio atualizado',
                          opt.value === 0 ? 'Desativado' : `Definido para ${opt.label}`
                        )
                      }
                      className={`py-1.5 rounded-sm text-[13px] font-semibold tabular-nums transition-all ${
                        active
                          ? 'bg-surface-container text-on-surface shadow-sm'
                          : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          {feedback && <p className="text-[12px] font-semibold text-pago px-1">{feedback}</p>}
        </section>

        {/* 3. Backup e Dados */}
        <section aria-labelledby="sec-backup" className="flex flex-col gap-2">
          <h2
            id="sec-backup"
            className="text-[12px] font-semibold uppercase tracking-wider text-on-surface-variant px-1"
          >
            Backup e Dados
          </h2>
          <div className="rounded-lg bg-surface-container hairline-card p-5 shadow-sm flex flex-col gap-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportJSON}
                className="h-10 px-4 rounded-md bg-surface-low border border-outline text-on-surface text-[13px] font-semibold inline-flex items-center gap-2 hover:bg-surface-high"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                Exportar backup JSON
              </button>

              <label className="h-10 px-4 rounded-md bg-surface-low border border-outline text-on-surface text-[13px] font-semibold inline-flex items-center gap-2 hover:bg-surface-high cursor-pointer">
                <Upload className="w-4 h-4" aria-hidden="true" />
                Restaurar backup
                <input type="file" accept="application/json" onChange={handleImportJSON} className="sr-only" />
              </label>

              <button
                type="button"
                onClick={onLoadSampleData}
                className="h-10 px-4 rounded-md bg-surface-container border border-outline text-on-surface-variant text-[13px] font-semibold inline-flex items-center gap-2 hover:text-on-surface"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                Carregar exemplos
              </button>
            </div>

            <div className="pt-3 border-t border-outline">
              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="h-10 px-4 rounded-md bg-atrasado-container text-atrasado text-[13px] font-semibold inline-flex items-center gap-2"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  Limpar todos os atendimentos
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2 bg-atrasado-container p-3 rounded-md">
                  <span className="text-[12px] font-semibold text-atrasado flex-1">
                    Esta ação apaga toda a agenda e o histórico financeiro. Continuar?
                  </span>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="h-8 px-3 rounded-sm bg-surface-container text-on-surface text-[12px] font-semibold"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllData();
                      setConfirmClear(false);
                    }}
                    className="h-8 px-3 rounded-sm bg-atrasado text-white text-[12px] font-semibold"
                  >
                    Apagar tudo
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Coluna Direita: Registro de Atividades (Trilha de Auditoria) */}
      <section aria-labelledby="sec-auditoria" className="flex flex-col gap-2">
        <h2
          id="sec-auditoria"
          className="text-[12px] font-semibold uppercase tracking-wider text-on-surface-variant px-1"
        >
          Registro de Atividades
        </h2>
        <div className="rounded-lg bg-surface-container hairline-card divide-y divide-outline shadow-sm overflow-hidden">
          {auditLogs.length === 0 ? (
            <p className="p-5 text-[14px] text-on-surface-variant">Nenhuma atividade registrada ainda.</p>
          ) : (
            auditLogs.slice(0, 20).map((log) => (
              <div key={log.id} className="px-5 py-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-on-surface">
                    {log.title || log.action}
                  </p>
                  {log.detail && (
                    <p className="text-[12px] font-medium text-on-surface-variant mt-0.5 truncate">
                      {log.detail}
                    </p>
                  )}
                </div>
                <span className="text-[12px] font-medium text-on-surface-variant tabular-nums shrink-0">
                  {new Date(log.timestamp).toLocaleString('pt-BR', {
                    day: '2-digit',
                    month: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

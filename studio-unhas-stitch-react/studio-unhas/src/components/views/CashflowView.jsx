import React, { useMemo, useState } from 'react';
import { Trash2, Download, Search, ArrowDown, Clock } from 'lucide-react';
import { SegmentedControl } from '../ui/SegmentedControl';
import { StatusBadge } from '../ui/StatusBadge';
import {
  PAYMENT_METHODS,
  formatBRL,
  formatDateShort,
  formatDateGroupLabel,
  getPaymentLabel,
  exportTransactionsCSV,
  todayISO,
} from '../../lib/format';

export function CashflowView({
  transactions,
  privacyMode,
  onSettleTransaction,
  onDeleteTransaction,
}) {
  const [basis, setBasis] = useState('cash');
  const [methodFilter, setMethodFilter] = useState('all');
  const [query, setQuery] = useState('');
  const today = todayISO();

  const metrics = useMemo(() => {
    const paid = transactions.filter((t) => t.paymentStatus === 'paid');
    const pending = transactions.filter((t) => t.paymentStatus !== 'paid');
    const totalReceived = paid.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
    const totalPending = pending.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
    const todayReceived = paid
      .filter((t) => (basis === 'cash' ? t.paidDate : t.serviceDate) === today)
      .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);

    const byMethod = PAYMENT_METHODS.map((m) => {
      const sum = paid
        .filter((t) => t.paymentMethod === m.id)
        .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
      const pct = totalReceived > 0 ? (sum / totalReceived) * 100 : 0;
      return { ...m, sum, pct };
    });

    return {
      totalReceived,
      totalPending,
      todayReceived,
      byMethod,
      paidCount: paid.length,
      pendingCount: pending.length,
    };
  }, [transactions, basis, today]);

  const filteredLedger = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions
      .filter((t) => {
        if (methodFilter === 'pending') return t.paymentStatus !== 'paid';
        if (methodFilter !== 'all') return t.paymentStatus === 'paid' && t.paymentMethod === methodFilter;
        return true;
      })
      .filter((t) => {
        if (!q) return true;
        return (
          (t.clientName || '').toLowerCase().includes(q) ||
          (t.services || []).join(' ').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const dateA = basis === 'cash' ? a.paidDate || a.serviceDate : a.serviceDate;
        const dateB = basis === 'cash' ? b.paidDate || b.serviceDate : b.serviceDate;
        return `${dateB} ${b.time || ''}`.localeCompare(`${dateA} ${a.time || ''}`);
      });
  }, [transactions, methodFilter, query, basis]);

  const groupedByDate = useMemo(() => {
    const groups = [];
    const map = new Map();
    filteredLedger.forEach((tx) => {
      const dateKey = basis === 'cash' ? tx.paidDate || 'Pendente de entrada' : tx.serviceDate;
      if (!map.has(dateKey)) {
        const entry = { dateKey, items: [], subtotal: 0 };
        map.set(dateKey, entry);
        groups.push(entry);
      }
      const g = map.get(dateKey);
      g.items.push(tx);
      g.subtotal += Number(tx.amount) || 0;
    });
    return groups;
  }, [filteredLedger, basis]);

  return (
    <div className="space-y-6">
      {/* 1. Segmented Control + Exportar CSV */}
      <section aria-label="Critério e exportação" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SegmentedControl
          ariaLabel="Critério de data do caixa"
          value={basis}
          onChange={setBasis}
          options={[
            { value: 'cash', label: 'Data que entrou' },
            { value: 'service', label: 'Data do atendimento' },
          ]}
        />

        <button
          type="button"
          onClick={() => exportTransactionsCSV(transactions)}
          className="inline-flex items-center justify-center gap-2 px-4 h-10 rounded-md bg-surface-container text-on-surface hairline-card text-[13px] font-semibold hover:bg-surface-low active:scale-[0.98] transition-all"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Exportar CSV</span>
        </button>
      </section>

      {/* 2. Card Principal "Resumo do Caixa" + Fita de Pulso */}
      <section
        aria-label="Resumo do Caixa"
        className="rounded-lg bg-surface-container hairline-card p-5 lg:p-6 shadow-sm flex flex-col gap-6"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[20px] font-semibold tracking-tight text-on-surface">Resumo do Caixa</h2>
          <span className="text-[13px] font-semibold text-on-surface-variant tabular-nums">
            {metrics.paidCount} recebimentos confirmados
          </span>
        </div>

        {/* 3 Métricas Alinhadas (Stitch Tinted Sub-cards) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 lg:gap-4">
          <div className="rounded-md bg-surface-low p-4 flex flex-col gap-1">
            <span className="text-[13px] font-semibold text-on-surface-variant">
              {basis === 'cash' ? 'Entrou no caixa' : 'Faturado recebido'}
            </span>
            <span className="text-[28px] lg:text-[32px] leading-tight font-bold tracking-tight text-on-surface tabular-nums">
              {formatBRL(metrics.totalReceived, privacyMode)}
            </span>
            <span className="text-[12px] font-medium text-on-surface-variant tabular-nums">
              {metrics.paidCount} recebimentos
            </span>
          </div>

          <div className="rounded-md bg-pago-container p-4 flex flex-col gap-1">
            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-pago">
              <ArrowDown className="w-4 h-4" aria-hidden="true" />
              Entrou hoje
            </span>
            <span className="text-[28px] lg:text-[32px] leading-tight font-bold tracking-tight text-pago tabular-nums">
              {formatBRL(metrics.todayReceived, privacyMode)}
            </span>
            <span className="text-[12px] font-medium text-pago opacity-90 tabular-nums">
              {formatDateShort(today)}
            </span>
          </div>

          <div className="rounded-md bg-pendente-container p-4 flex flex-col gap-1">
            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-pendente">
              <Clock className="w-4 h-4" aria-hidden="true" />
              A receber
            </span>
            <span className="text-[28px] lg:text-[32px] leading-tight font-bold tracking-tight text-pendente tabular-nums">
              {formatBRL(metrics.totalPending, privacyMode)}
            </span>
            <span className="text-[12px] font-medium text-pendente opacity-90 tabular-nums">
              {metrics.pendingCount} {metrics.pendingCount === 1 ? 'cliente pendente' : 'clientes pendentes'}
            </span>
          </div>
        </div>

        {/* 3. Fita de Pulso do Caixa */}
        <div className="pt-4 border-t border-outline flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <span className="text-[17px] font-semibold text-on-surface">Fita de Pulso do Caixa</span>
            <span className="text-[12px] font-medium text-on-surface-variant">
              Distribuição proporcional por forma de pagamento
            </span>
          </div>

          <div
            className="w-full h-3.5 rounded-full overflow-hidden flex gap-0.5 bg-surface-low"
            role="img"
            aria-label="Distribuição proporcional por forma de pagamento"
          >
            {metrics.byMethod.map((m) =>
              m.pct > 0 ? (
                <div
                  key={m.id}
                  style={{ width: `${m.pct}%` }}
                  className={`h-full ${m.barClass}`}
                  title={`${m.label}: ${formatBRL(m.sum, privacyMode)} (${m.pct.toFixed(0)}%)`}
                />
              ) : null
            )}
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 lg:gap-3">
            {metrics.byMethod.map((m) => (
              <div
                key={m.id}
                className="rounded-md bg-surface-low px-3 py-3 flex items-center justify-between gap-2"
              >
                <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-on-surface-variant">
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${m.barClass}`} aria-hidden="true" />
                  {m.label}
                </span>
                <span className="text-[14px] font-semibold text-on-surface tabular-nums">
                  {formatBRL(m.sum, privacyMode)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Busca + Chips Horizontais */}
      <div className="flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <label htmlFor="ledger-search" className="sr-only">
            Buscar cliente ou serviço
          </label>
          <input
            id="ledger-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar cliente ou serviço…"
            className="w-full h-11 pl-10 pr-4 rounded-md bg-surface-container border border-outline text-on-surface placeholder:text-on-surface-variant"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
          {[
            { id: 'all', label: 'Todos' },
            ...PAYMENT_METHODS,
            { id: 'pending', label: 'A receber' },
          ].map((chip) => {
            const active = methodFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                aria-pressed={active}
                onClick={() => setMethodFilter(chip.id)}
                className={`h-10 px-4 rounded-full text-[13px] font-semibold whitespace-nowrap border transition-colors ${
                  active
                    ? 'bg-on-surface text-surface-container border-on-surface'
                    : 'bg-surface-container text-on-surface-variant border-outline hover:text-on-surface'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. Extrato Agrupado por Data */}
      {groupedByDate.length === 0 ? (
        <div className="rounded-lg bg-surface-container hairline-card p-8 text-center">
          <p className="text-[17px] font-semibold text-on-surface">Nenhum lançamento encontrado</p>
          <p className="text-[14px] text-on-surface-variant mt-1">
            Ajuste o filtro ou registre um novo atendimento no botão + Novo.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {groupedByDate.map((group) => (
            <section key={group.dateKey} className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-[12px] font-semibold uppercase tracking-wider text-on-surface-variant">
                  {formatDateGroupLabel(group.dateKey)} — {formatBRL(group.subtotal, privacyMode)}
                </h3>
                <span className="text-[12px] font-medium text-on-surface-variant tabular-nums">
                  {group.items.length} {group.items.length === 1 ? 'registro' : 'registros'}
                </span>
              </div>

              <div className="rounded-lg bg-surface-container hairline-card divide-y divide-outline shadow-sm overflow-hidden">
                {group.items.map((tx) => {
                  const isPaid = tx.paymentStatus === 'paid';
                  const isOverdue = !isPaid && tx.dueDate && tx.dueDate < today;
                  return (
                    <article
                      key={tx.id}
                      className="px-4 lg:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start sm:items-center gap-4 min-w-0">
                        <span className="text-[13px] font-semibold text-on-surface-variant tabular-nums w-12 shrink-0 pt-0.5 sm:pt-0">
                          {tx.time || '—'}
                        </span>
                        <div className="min-w-0">
                          <p className="text-[16px] font-semibold text-on-surface truncate">
                            {tx.clientName}
                          </p>
                          <p className="text-[14px] text-on-surface-variant truncate">
                            {(tx.services || []).join(' · ')}
                            {isPaid && tx.paidDate && tx.paidDate !== tx.serviceDate
                              ? ` · Entrou ${formatDateShort(tx.paidDate)}`
                              : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pl-16 sm:pl-0">
                        <StatusBadge
                          variant={isPaid ? 'paid' : isOverdue ? 'overdue' : 'pending'}
                          label={
                            isPaid
                              ? getPaymentLabel(tx.paymentMethod)
                              : isOverdue
                              ? 'Atrasado'
                              : 'A receber'
                          }
                        />

                        {!isPaid && (
                          <button
                            type="button"
                            onClick={() => onSettleTransaction(tx)}
                            className="px-3 py-1.5 rounded-md bg-framboesa-tint text-on-framboesa-tint text-[12px] font-semibold hover:opacity-85 transition-opacity"
                          >
                            Receber
                          </button>
                        )}

                        <span
                          className={`text-[15px] font-semibold tabular-nums min-w-[84px] text-right ${
                            isOverdue
                              ? 'text-atrasado'
                              : !isPaid
                              ? 'text-pendente'
                              : 'text-on-surface'
                          }`}
                        >
                          {formatBRL(tx.amount, privacyMode)}
                        </span>

                        <button
                          type="button"
                          onClick={() => onDeleteTransaction(tx.id)}
                          aria-label={`Excluir lançamento de ${tx.clientName}`}
                          className="w-8 h-8 inline-flex items-center justify-center rounded-md text-on-surface-variant hover:text-atrasado hover:bg-atrasado-container transition-colors"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

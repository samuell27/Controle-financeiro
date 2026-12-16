import React, { useMemo } from 'react';
import { CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { StatusBadge } from '../ui/StatusBadge';
import { WhatsAppIcon } from '../ui/WhatsAppIcon';
import { formatBRL, formatDateShort, buildWhatsAppLink, todayISO } from '../../lib/format';

export function ReceivablesView({ transactions, privacyMode, onSettleTransaction }) {
  const today = todayISO();

  const pendingList = useMemo(() => {
    return transactions
      .filter((t) => t.paymentStatus !== 'paid')
      .sort((a, b) => (a.dueDate || a.serviceDate).localeCompare(b.dueDate || b.serviceDate));
  }, [transactions]);

  const totals = useMemo(() => {
    let overdue = 0;
    let overdueCount = 0;
    let total = 0;
    pendingList.forEach((t) => {
      const val = Number(t.amount) || 0;
      total += val;
      if ((t.dueDate || t.serviceDate) < today) {
        overdue += val;
        overdueCount += 1;
      }
    });
    return { total, overdue, overdueCount };
  }, [pendingList, today]);

  return (
    <div className="space-y-6">
      {/* 1. Topo com 2 Cards Lado a Lado (Stitch) */}
      <section aria-label="Resumo de pendências" className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <article className="rounded-lg bg-surface-container hairline-card p-5 lg:p-6 shadow-sm flex flex-col gap-1">
          <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-on-surface-variant">
            <Clock className="w-4 h-4 text-pendente" aria-hidden="true" />
            Total a receber
          </span>
          <span className="text-[30px] lg:text-[34px] leading-tight font-bold tracking-tight text-on-surface tabular-nums">
            {formatBRL(totals.total, privacyMode)}
          </span>
          <span className="text-[12px] font-medium text-on-surface-variant tabular-nums">
            {pendingList.length} {pendingList.length === 1 ? 'cliente' : 'clientes'}
          </span>
        </article>

        <article className="rounded-lg bg-atrasado-container hairline-card p-5 lg:p-6 shadow-sm flex flex-col gap-1">
          <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-atrasado">
            <AlertCircle className="w-4 h-4" aria-hidden="true" />
            Em atraso
          </span>
          <span className="text-[30px] lg:text-[34px] leading-tight font-bold tracking-tight text-atrasado tabular-nums">
            {formatBRL(totals.overdue, privacyMode)}
          </span>
          <span className="text-[12px] font-medium text-atrasado tabular-nums">
            {totals.overdueCount}{' '}
            {totals.overdueCount === 1 ? 'cobrança vencida' : 'cobranças vencidas'}
          </span>
        </article>
      </section>

      {/* 2. Lista de Pendências */}
      {pendingList.length === 0 ? (
        <section className="rounded-lg bg-surface-container hairline-card p-8 text-center">
          <CheckCircle2 className="w-8 h-8 text-pago mx-auto mb-3" aria-hidden="true" />
          <h2 className="text-[17px] font-semibold text-on-surface">Tudo em dia</h2>
          <p className="text-[14px] text-on-surface-variant mt-1">
            Nenhuma cliente com pagamento pendente no momento.
          </p>
        </section>
      ) : (
        <section aria-label="Lista de pendências" className="flex flex-col gap-3.5">
          {pendingList.map((tx) => {
            const due = tx.dueDate || tx.serviceDate;
            const isOverdue = due < today;
            const isDueToday = due === today;
            const msg = `Olá ${tx.clientName}! Tudo bem? Passando para lembrar do atendimento de ${(
              tx.services || []
            ).join(', ')} no valor de ${formatBRL(
              tx.amount,
              false
            )}. Quando puder acertar, pode ser via Pix ou cartão. Obrigada!`;

            return (
              <article
                key={tx.id}
                className="rounded-lg bg-surface-container hairline-card p-5 lg:p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="min-w-0 flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-[20px] font-semibold tracking-tight text-on-surface">
                      {tx.clientName}
                    </h2>
                    <StatusBadge
                      variant={isOverdue ? 'overdue' : 'pending'}
                      label={
                        isOverdue
                          ? 'Atrasado'
                          : isDueToday
                          ? 'Vence hoje'
                          : `Vence ${formatDateShort(due)}`
                      }
                    />
                  </div>
                  <p className="text-[15px] text-on-surface">{(tx.services || []).join(' · ')}</p>
                  <p className="text-[12px] font-medium text-on-surface-variant tabular-nums">
                    Atendimento em {formatDateShort(tx.serviceDate)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 shrink-0">
                  <span
                    className={`text-[24px] font-bold tabular-nums ${
                      isOverdue ? 'text-atrasado' : 'text-pendente'
                    }`}
                  >
                    {formatBRL(tx.amount, privacyMode)}
                  </span>

                  <div className="flex items-center gap-2">
                    <a
                      href={buildWhatsAppLink(tx.phone, msg)}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Enviar lembrete no WhatsApp para ${tx.clientName}`}
                      className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-md bg-pago-container text-pago text-[13px] font-semibold hover:opacity-90 transition-opacity"
                    >
                      <WhatsAppIcon className="w-4 h-4" />
                      <span>Lembrar</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => onSettleTransaction(tx)}
                      className="inline-flex items-center justify-center px-4 h-10 rounded-md bg-primary text-on-primary text-[13px] font-semibold hover:opacity-95 active:scale-[0.98] transition-all"
                    >
                      Registrar pagamento
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}

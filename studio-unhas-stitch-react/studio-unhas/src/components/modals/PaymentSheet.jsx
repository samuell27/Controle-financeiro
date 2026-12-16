import React, { useState, useEffect } from 'react';
import { QrCode, CreditCard, Landmark, Banknote } from 'lucide-react';
import { Sheet } from '../ui/Sheet';
import { SegmentedControl } from '../ui/SegmentedControl';
import { PAYMENT_METHODS, formatBRL, todayISO } from '../../lib/format';

const METHOD_ICONS = {
  pix: QrCode,
  credit: CreditCard,
  debit: Landmark,
  cash: Banknote,
};

export function PaymentSheet({ open, target, mode = 'settle', onClose, onConfirm }) {
  const today = todayISO();
  const [paymentStatus, setPaymentStatus] = useState('paid');
  const [paymentMethod, setPaymentMethod] = useState('pix');
  const [paidDate, setPaidDate] = useState(today);
  const [dueDate, setDueDate] = useState(today);
  const [amount, setAmount] = useState('');

  useEffect(() => {
    if (!open || !target) return;
    setPaymentStatus('paid');
    setPaymentMethod('pix');
    setPaidDate(today);
    setDueDate(target.dueDate || today);
    setAmount(String(target.amount ?? ''));
  }, [open, target, today]);

  if (!target) return null;

  function handleSubmit(e) {
    e.preventDefault();
    const val = Number(String(amount).replace(',', '.')) || Number(target.amount) || 0;
    onConfirm({
      amount: val,
      paymentStatus: mode === 'settle' ? 'paid' : paymentStatus,
      paymentMethod,
      paidDate,
      dueDate,
    });
    onClose();
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={mode === 'complete' ? 'Concluir e faturar' : 'Registrar pagamento'}
      subtitle={`${target.clientName} · ${(target.services || []).join(', ')}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="pay-amount" className="text-[13px] font-semibold text-on-surface">
            Valor final
          </label>
          <div className="flex items-center gap-2 rounded-md bg-surface-low border border-outline px-3 py-2.5 focus-within:ring-2 focus-within:ring-primary">
            <span className="text-[17px] font-semibold text-on-surface-variant">R$</span>
            <input
              id="pay-amount"
              type="text"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full bg-transparent border-0 p-0 text-[24px] font-bold text-on-surface tabular-nums focus:outline-none"
            />
          </div>
        </div>

        {mode === 'complete' && (
          <SegmentedControl
            ariaLabel="Pagamento agora ou depois"
            value={paymentStatus}
            onChange={setPaymentStatus}
            options={[
              { value: 'paid', label: 'Pagou agora' },
              { value: 'pending', label: 'Vai pagar depois' },
            ]}
          />
        )}

        {mode === 'settle' || paymentStatus === 'paid' ? (
          <>
            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold text-on-surface">Forma de pagamento</span>
              <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Forma de pagamento">
                {PAYMENT_METHODS.map((m) => {
                  const Icon = METHOD_ICONS[m.id] || Banknote;
                  const active = paymentMethod === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setPaymentMethod(m.id)}
                      className={`flex items-center justify-center gap-2 py-3 px-3 rounded-md text-[15px] font-semibold transition-colors ${
                        active
                          ? 'border-2 border-primary bg-framboesa-tint text-on-framboesa-tint'
                          : 'border border-outline bg-surface-low text-on-surface hover:bg-surface-high'
                      }`}
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="pay-date" className="text-[13px] font-semibold text-on-surface">
                Data em que entrou no caixa
              </label>
              <input
                id="pay-date"
                type="date"
                value={paidDate}
                onChange={(e) => setPaidDate(e.target.value)}
                className="w-full h-11 px-3 rounded-md bg-surface-low border border-outline text-on-surface tabular-nums"
              />
            </div>
          </>
        ) : (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="pay-due" className="text-[13px] font-semibold text-on-surface">
              Previsão de pagamento
            </label>
            <input
              id="pay-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full h-11 px-3 rounded-md bg-surface-low border border-outline text-on-surface tabular-nums"
            />
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="h-11 px-4 rounded-md bg-surface-low text-on-surface text-[14px] font-semibold"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="h-11 px-5 rounded-md bg-primary text-on-primary text-[14px] font-semibold hover:opacity-95"
          >
            {mode === 'complete'
              ? paymentStatus === 'paid'
                ? `Receber ${formatBRL(amount)}`
                : 'Salvar em A receber'
              : 'Confirmar recebimento'}
          </button>
        </div>
      </form>
    </Sheet>
  );
}

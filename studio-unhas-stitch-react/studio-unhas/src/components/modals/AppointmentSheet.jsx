import React, { useState, useEffect } from 'react';
import { Sheet } from '../ui/Sheet';
import { SegmentedControl } from '../ui/SegmentedControl';
import { PAYMENT_METHODS, todayISO, addDaysISO, formatBRL } from '../../lib/format';

export function AppointmentSheet({
  open,
  mode = 'appointment',
  initialDate,
  editingItem,
  servicesCatalog,
  onClose,
  onSaveAppointment,
  onSaveTransaction,
}) {
  const today = todayISO();
  const [clientName, setClientName] = useState('');
  const [phone, setPhone] = useState('');
  const [date, setDate] = useState(initialDate || today);
  const [time, setTime] = useState('10:00');
  const [selectedServices, setSelectedServices] = useState([]);
  const [amount, setAmount] = useState('');
  const [duration, setDuration] = useState(60);
  const [notes, setNotes] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('paid');
  const [paymentMethod, setPaymentMethod] = useState('pix');
  const [paidDate, setPaidDate] = useState(today);
  const [dueDate, setDueDate] = useState(today);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingItem) {
      setClientName(editingItem.clientName || '');
      setPhone(editingItem.phone || '');
      setDate(editingItem.date || today);
      setTime(editingItem.time || '10:00');
      setSelectedServices(editingItem.services || []);
      setAmount(String(editingItem.amount ?? ''));
      setDuration(editingItem.duration || 60);
      setNotes(editingItem.notes || '');
    } else {
      setClientName('');
      setPhone('');
      setDate(initialDate || today);
      setTime('10:00');
      setSelectedServices([]);
      setAmount('');
      setDuration(60);
      setNotes('');
      setPaymentStatus('paid');
      setPaymentMethod('pix');
      setPaidDate(today);
      setDueDate(today);
    }
  }, [open, editingItem, initialDate, today]);

  function toggleService(svc) {
    const exists = selectedServices.includes(svc.name);
    const next = exists
      ? selectedServices.filter((s) => s !== svc.name)
      : [...selectedServices, svc.name];
    setSelectedServices(next);

    const matched = servicesCatalog.filter((s) => next.includes(s.name));
    const totalVal = matched.reduce((acc, s) => acc + s.price, 0);
    const totalMin = matched.reduce((acc, s) => acc + s.duration, 0);
    if (matched.length > 0) {
      setAmount(String(totalVal));
      setDuration(totalMin);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!clientName.trim()) {
      setError('Informe o nome da cliente.');
      return;
    }
    const numericAmount = Number(String(amount).replace(',', '.'));
    if (!numericAmount || numericAmount <= 0) {
      setError('Informe um valor maior que zero.');
      return;
    }
    const servicesList = selectedServices.length > 0 ? selectedServices : ['Atendimento avulso'];

    if (mode === 'appointment') {
      onSaveAppointment({
        id: editingItem?.id,
        clientName: clientName.trim(),
        phone: phone.trim(),
        date,
        time,
        services: servicesList,
        duration,
        amount: numericAmount,
        status: editingItem?.status || 'scheduled',
        notes: notes.trim(),
      });
    } else {
      onSaveTransaction({
        clientName: clientName.trim(),
        phone: phone.trim(),
        services: servicesList,
        serviceDate: date,
        time,
        amount: numericAmount,
        paymentStatus,
        paymentMethod: paymentStatus === 'paid' ? paymentMethod : null,
        paidDate: paymentStatus === 'paid' ? paidDate : null,
        dueDate: paymentStatus === 'paid' ? paidDate : dueDate,
      });
    }
    onClose();
  }

  const title =
    mode === 'appointment'
      ? editingItem
        ? 'Editar agendamento'
        : 'Novo agendamento'
      : 'Novo lançamento no caixa';

  return (
    <Sheet open={open} onClose={onClose} title={title} subtitle="Preenchimento rápido em segundos">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="f-client" className="text-[13px] font-semibold text-on-surface">
              Nome da cliente
            </label>
            <input
              id="f-client"
              type="text"
              required
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="Ex.: Camila Mendes"
              className="w-full h-11 px-3 rounded-md bg-surface-low border border-outline text-on-surface placeholder:text-on-surface-variant"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="f-phone" className="text-[13px] font-semibold text-on-surface-variant">
              WhatsApp (opcional)
            </label>
            <input
              id="f-phone"
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(67) 99999-9999"
              className="w-full h-11 px-3 rounded-md bg-surface-low border border-outline text-on-surface tabular-nums placeholder:text-on-surface-variant"
            />
          </div>
        </div>

        {/* Chips de Serviços (Stitch) */}
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-semibold text-on-surface">Serviços</span>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Selecionar serviços">
            {servicesCatalog.map((svc) => {
              const active = selectedServices.includes(svc.name);
              return (
                <button
                  key={svc.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleService(svc)}
                  className={`px-3 py-1.5 rounded-full text-[13px] font-semibold tabular-nums border transition-colors ${
                    active
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-surface-low text-on-surface border-outline hover:bg-surface-high'
                  }`}
                >
                  {svc.name} {formatBRL(svc.price).replace(',00', '')}
                </button>
              );
            })}
          </div>
        </div>

        {/* Data + Horário + Valor */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="f-date" className="text-[13px] font-semibold text-on-surface">
                Data
              </label>
              <button
                type="button"
                onClick={() => setDate(date === today ? addDaysISO(today, 1) : today)}
                className="text-[12px] font-semibold text-primary hover:underline"
              >
                {date === today ? 'Amanhã' : 'Hoje'}
              </button>
            </div>
            <input
              id="f-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full h-11 px-3 rounded-md bg-surface-low border border-outline text-on-surface tabular-nums"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="f-time" className="text-[13px] font-semibold text-on-surface">
              Horário
            </label>
            <input
              id="f-time"
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full h-11 px-3 rounded-md bg-surface-low border border-outline text-on-surface tabular-nums"
            />
          </div>

          <div className="col-span-2 sm:col-span-1 flex flex-col gap-1.5">
            <label htmlFor="f-amount" className="text-[13px] font-semibold text-on-surface">
              Valor (R$)
            </label>
            <input
              id="f-amount"
              type="text"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="70,00"
              className="w-full h-11 px-3 rounded-md bg-surface-low border border-outline text-on-surface font-bold tabular-nums"
            />
          </div>
        </div>

        {mode === 'appointment' ? (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="f-notes" className="text-[13px] font-semibold text-on-surface-variant">
              Observação (opcional)
            </label>
            <input
              id="f-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex.: esmalte renda claro, formato amendoado"
              className="w-full h-11 px-3 rounded-md bg-surface-low border border-outline text-on-surface placeholder:text-on-surface-variant"
            />
          </div>
        ) : (
          <div className="space-y-3 pt-2 border-t border-outline">
            <SegmentedControl
              ariaLabel="Situação do pagamento"
              value={paymentStatus}
              onChange={setPaymentStatus}
              options={[
                { value: 'paid', label: 'Recebido' },
                { value: 'pending', label: 'A receber depois' },
              ]}
            />

            {paymentStatus === 'paid' ? (
              <div className="space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PAYMENT_METHODS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={paymentMethod === m.id}
                      onClick={() => setPaymentMethod(m.id)}
                      className={`h-10 rounded-md text-[13px] font-semibold border transition-colors ${
                        paymentMethod === m.id
                          ? 'border-2 border-primary bg-framboesa-tint text-on-framboesa-tint'
                          : 'border-outline bg-surface-low text-on-surface'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="f-paid-date" className="text-[13px] font-semibold text-on-surface">
                    Data em que entrou no caixa
                  </label>
                  <input
                    id="f-paid-date"
                    type="date"
                    value={paidDate}
                    onChange={(e) => setPaidDate(e.target.value)}
                    className="w-full h-11 px-3 rounded-md bg-surface-low border border-outline text-on-surface tabular-nums"
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="f-due-date" className="text-[13px] font-semibold text-on-surface">
                  Previsão de recebimento
                </label>
                <input
                  id="f-due-date"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full h-11 px-3 rounded-md bg-surface-low border border-outline text-on-surface tabular-nums"
                />
              </div>
            )}
          </div>
        )}

        {error && (
          <p role="alert" className="text-[13px] text-atrasado bg-atrasado-container px-3 py-2 rounded-md">
            {error}
          </p>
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
            {mode === 'appointment' ? 'Salvar agendamento' : 'Salvar lançamento'}
          </button>
        </div>
      </form>
    </Sheet>
  );
}

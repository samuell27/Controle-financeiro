import React, { useMemo, useState } from 'react';
import {
  TrendingUp,
  Pencil,
  Trash2,
  AlertTriangle,
  CalendarPlus,
  Check,
  Clock,
} from 'lucide-react';
import { SegmentedControl } from '../ui/SegmentedControl';
import { StatusBadge } from '../ui/StatusBadge';
import { WhatsAppIcon } from '../ui/WhatsAppIcon';
import {
  todayISO,
  addDaysISO,
  formatBRL,
  formatDateShort,
  formatWeekdayShort,
  buildWhatsAppLink,
} from '../../lib/format';

export function AgendaView({
  appointments,
  privacyMode,
  onNewAppointment,
  onEditAppointment,
  onToggleConfirm,
  onCompleteAppointment,
  onDeleteAppointment,
}) {
  const today = todayISO();
  const [selectedDate, setSelectedDate] = useState(today);
  const [scope, setScope] = useState('day');

  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDaysISO(today, i)),
    [today]
  );

  const countByDate = useMemo(() => {
    const map = {};
    appointments.forEach((a) => {
      map[a.date] = (map[a.date] || 0) + 1;
    });
    return map;
  }, [appointments]);

  const filtered = useMemo(() => {
    const weekEnd = addDaysISO(today, 6);
    return appointments
      .filter((a) => {
        if (scope === 'day') return a.date === selectedDate;
        if (scope === 'week') return a.date >= today && a.date <= weekEnd;
        return a.date >= today;
      })
      .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  }, [appointments, scope, selectedDate, today]);

  const conflictIds = useMemo(() => {
    const set = new Set();
    const byDate = {};
    filtered.forEach((a) => {
      byDate[a.date] = byDate[a.date] || [];
      byDate[a.date].push(a);
    });
    Object.values(byDate).forEach((list) => {
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          if (list[i].time === list[j].time) {
            set.add(list[i].id);
            set.add(list[j].id);
          }
        }
      }
    });
    return set;
  }, [filtered]);

  const forecast = useMemo(
    () => filtered.reduce((acc, a) => acc + (Number(a.amount) || 0), 0),
    [filtered]
  );

  return (
    <div className="space-y-5">
      {/* 1. Controle Segmentado + Previsão de Faturamento */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SegmentedControl
          ariaLabel="Visualização da agenda"
          value={scope}
          onChange={setScope}
          options={[
            { value: 'day', label: 'Dia' },
            { value: 'week', label: '7 dias' },
            { value: 'upcoming', label: 'Futuros' },
          ]}
        />

        <div className="rounded-md bg-surface-container hairline-card px-4 py-2 flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-pago shrink-0" aria-hidden="true" />
          <span className="text-[13px] font-semibold text-on-surface tabular-nums">
            Previsão: {formatBRL(forecast, privacyMode)} · {filtered.length}{' '}
            {filtered.length === 1 ? 'horário' : 'horários'}
          </span>
        </div>
      </section>

      {/* 2. Faixa Horizontal de Calendário Semanal */}
      {scope === 'day' && (
        <section
          aria-label="Calendário semanal"
          className="rounded-lg bg-surface-container hairline-card p-3 shadow-sm"
        >
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {weekDays.map((iso) => {
              const active = iso === selectedDate;
              const count = countByDate[iso] || 0;
              const dayNum = iso.slice(8, 10);
              return (
                <button
                  key={iso}
                  type="button"
                  aria-current={active ? 'date' : undefined}
                  onClick={() => setSelectedDate(iso)}
                  className={`flex flex-col items-center justify-center gap-1 py-2.5 rounded-md transition-colors ${
                    active
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'text-on-surface hover:bg-surface-low'
                  }`}
                >
                  <span
                    className={`text-[12px] font-medium ${
                      active ? 'text-on-primary/90' : 'text-on-surface-variant'
                    }`}
                  >
                    {formatWeekdayShort(iso)}
                  </span>
                  <span className="text-[17px] font-semibold tabular-nums">{dayNum}</span>
                  <span
                    aria-hidden="true"
                    className={`w-1.5 h-1.5 rounded-full ${
                      count > 0 ? (active ? 'bg-on-primary' : 'bg-primary opacity-70') : 'bg-transparent'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. Lista de Cards de Agendamentos */}
      {filtered.length === 0 ? (
        <section className="rounded-lg bg-surface-container hairline-card p-8 text-center">
          <CalendarPlus className="w-8 h-8 text-on-surface-variant mx-auto mb-3" aria-hidden="true" />
          <h2 className="text-[17px] font-semibold text-on-surface">Nenhum horário marcado</h2>
          <p className="text-[14px] text-on-surface-variant mt-1 max-w-sm mx-auto">
            Agende clientes por data e hora para confirmar no WhatsApp e faturar em um toque.
          </p>
          <button
            type="button"
            onClick={() => onNewAppointment(selectedDate)}
            className="mt-4 h-10 px-5 rounded-md bg-primary text-on-primary text-[14px] font-semibold"
          >
            Agendar horário
          </button>
        </section>
      ) : (
        <section aria-label="Lista de agendamentos" className="flex flex-col gap-3.5">
          {filtered.map((apt) => {
            const hasConflict = conflictIds.has(apt.id);
            const waMsg = `Olá ${apt.clientName}! Passando para confirmar seu horário no Studio Unhas dia ${formatDateShort(
              apt.date
            )} às ${apt.time} (${(apt.services || []).join(', ')}). Tudo certo?`;

            return (
              <article
                key={apt.id}
                className="rounded-lg bg-surface-container hairline-card p-4 lg:p-5 shadow-sm flex flex-col gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="shrink-0 rounded-md bg-surface-low px-3 py-2 text-center min-w-[70px]">
                      <p className="text-[17px] font-bold tabular-nums text-on-surface leading-none">
                        {apt.time}
                      </p>
                      <p className="text-[12px] font-medium text-on-surface-variant mt-1 tabular-nums">
                        {scope === 'day' ? `${apt.duration || 60} min` : formatDateShort(apt.date).slice(0, 5)}
                      </p>
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-[17px] font-semibold text-on-surface truncate">
                          {apt.clientName}
                        </h3>
                        <StatusBadge
                          variant={apt.status === 'confirmed' ? 'confirmed' : 'scheduled'}
                          label={apt.status === 'confirmed' ? 'Confirmado' : 'Agendado'}
                        />
                      </div>
                      <p className="text-[14px] text-on-surface-variant mt-1">
                        {(apt.services || []).join(' · ')}
                      </p>
                      {apt.notes && (
                        <p className="text-[12px] text-on-surface-variant mt-1 italic">{apt.notes}</p>
                      )}
                      {hasConflict && (
                        <p className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-atrasado bg-atrasado-container px-2.5 py-1 rounded-md mt-2">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          Conflito de horário detectado neste dia
                        </p>
                      )}
                    </div>
                  </div>

                  <span className="text-[17px] font-bold tabular-nums text-on-surface shrink-0">
                    {formatBRL(apt.amount, privacyMode)}
                  </span>
                </div>

                <footer className="pt-3 border-t border-outline flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onToggleConfirm(apt.id)}
                      className="h-9 px-3 rounded-md bg-surface-low text-on-surface text-[12px] font-semibold inline-flex items-center gap-1.5 hover:bg-surface-high transition-colors"
                    >
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      {apt.status === 'confirmed' ? 'Desconfirmar' : 'Confirmar'}
                    </button>

                    <a
                      href={buildWhatsAppLink(apt.phone, waMsg)}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Enviar WhatsApp para ${apt.clientName}`}
                      className="h-9 px-3 rounded-md bg-pago-container text-pago text-[12px] font-semibold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity"
                    >
                      <WhatsAppIcon className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">WhatsApp</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => onEditAppointment(apt)}
                      aria-label={`Editar agendamento de ${apt.clientName}`}
                      title="Editar"
                      className="w-9 h-9 inline-flex items-center justify-center rounded-md bg-surface-low text-on-surface-variant hover:text-on-surface transition-colors"
                    >
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteAppointment(apt.id)}
                      aria-label={`Excluir agendamento de ${apt.clientName}`}
                      title="Excluir"
                      className="w-9 h-9 inline-flex items-center justify-center rounded-md bg-surface-low text-on-surface-variant hover:text-atrasado hover:bg-atrasado-container transition-colors"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onCompleteAppointment(apt)}
                    className="h-9 px-4 rounded-md bg-primary text-on-primary text-[13px] font-semibold inline-flex items-center gap-1.5 hover:opacity-95 active:scale-[0.98] transition-all"
                  >
                    <Check className="w-4 h-4" aria-hidden="true" />
                    Concluir e faturar
                  </button>
                </footer>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}

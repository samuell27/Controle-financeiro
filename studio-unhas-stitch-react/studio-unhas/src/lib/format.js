export const PAYMENT_METHODS = [
  { id: 'pix', label: 'Pix', shortLabel: 'Pix', barClass: 'bg-pix-bar' },
  { id: 'credit', label: 'Crédito', shortLabel: 'Crédito', barClass: 'bg-credito-bar' },
  { id: 'debit', label: 'Débito', shortLabel: 'Débito', barClass: 'bg-debito-bar' },
  { id: 'cash', label: 'Dinheiro', shortLabel: 'Dinheiro', barClass: 'bg-dinheiro-bar' },
];

export const DEFAULT_SERVICES = [
  { id: 'mao', name: 'Mão', price: 35, duration: 40 },
  { id: 'pe', name: 'Pé', price: 40, duration: 45 },
  { id: 'pe-mao', name: 'Pé e Mão', price: 70, duration: 80 },
  { id: 'gel', name: 'Esmaltação em Gel', price: 90, duration: 70 },
  { id: 'alongamento', name: 'Alongamento Fibra', price: 160, duration: 120 },
  { id: 'manutencao', name: 'Manutenção Gel', price: 110, duration: 90 },
  { id: 'spa-pes', name: 'Spa dos Pés', price: 55, duration: 45 },
];

export function formatBRL(value, privacyMode = false) {
  if (privacyMode) return 'R$ ••••';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number(value) || 0);
}

export function todayISO() {
  const d = new Date();
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 10);
}

export function addDaysISO(baseIso, days) {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function formatDateShort(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(dt);
}

export function formatDateGroupLabel(iso) {
  const today = todayISO();
  const yesterday = addDaysISO(today, -1);
  if (iso === today) return 'HOJE';
  if (iso === yesterday) return 'ONTEM';
  if (!iso || iso === 'Pendente de entrada') return 'PENDENTE DE ENTRADA';
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
  })
    .format(dt)
    .toUpperCase();
}

export function formatWeekdayShort(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const raw = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' })
    .format(dt)
    .replace('.', '');
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function getPaymentLabel(methodId) {
  return PAYMENT_METHODS.find((m) => m.id === methodId)?.label || 'A receber';
}

export function buildWhatsAppLink(phone, message) {
  const digits = String(phone || '').replace(/\D/g, '');
  const full = digits.length >= 10 && !digits.startsWith('55') ? `55${digits}` : digits;
  const encoded = encodeURIComponent(message);
  return full ? `https://wa.me/${full}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export function exportTransactionsCSV(records) {
  const headers = [
    'Cliente',
    'Serviços',
    'Data Atendimento',
    'Horário',
    'Status Pagamento',
    'Forma Pagamento',
    'Data Recebimento',
    'Vencimento',
    'Valor (R$)',
  ];

  const rows = records.map((r) => [
    `"${(r.clientName || '').replace(/"/g, '""')}"`,
    `"${(r.services || []).join(', ').replace(/"/g, '""')}"`,
    r.serviceDate || '',
    r.time || '',
    r.paymentStatus === 'paid' ? 'Pago' : 'A receber',
    r.paymentStatus === 'paid' ? getPaymentLabel(r.paymentMethod) : 'Pendente',
    r.paidDate || '',
    r.dueDate || '',
    (Number(r.amount) || 0).toFixed(2).replace('.', ','),
  ]);

  const csv = '\uFEFF' + [headers.join(';'), ...rows.map((row) => row.join(';'))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `studio-unhas-caixa-${todayISO()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

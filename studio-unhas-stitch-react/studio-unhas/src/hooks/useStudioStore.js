import { useState, useEffect, useCallback, useRef } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { createSeedData } from '../lib/seedData';
import { DEFAULT_SERVICES, formatBRL, getPaymentLabel, todayISO } from '../lib/format';

const LOCAL_STORAGE_KEY = 'studio-unhas-v2-state';

const DEFAULT_SETTINGS = {
  pinHash: null,
  autoLockMinutes: 5,
  services: DEFAULT_SERVICES,
};

function readLocalState() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function useStudioStore(user) {
  const [appointments, setAppointments] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState(null);
  const [undoItem, setUndoItem] = useState(null);
  const undoTimerRef = useRef(null);

  const isCloudMode = Boolean(isFirebaseConfigured && db && user && !user.isLocalDemo);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return undefined;
    }

    if (isCloudMode) {
      setLoading(true);
      const userDocRef = doc(db, 'users', user.uid, 'studio', 'state');
      const unsub = onSnapshot(
        userDocRef,
        (snap) => {
          if (snap.exists()) {
            const data = snap.data();
            setAppointments(data.appointments || []);
            setTransactions(data.transactions || []);
            setAuditLogs(data.auditLogs || []);
            setSettings({ ...DEFAULT_SETTINGS, ...(data.settings || {}) });
          } else {
            const seed = createSeedData();
            setAppointments(seed.appointments);
            setTransactions(seed.transactions);
            setAuditLogs(seed.auditLogs);
            setSettings(DEFAULT_SETTINGS);
            setDoc(userDocRef, { ...seed, settings: DEFAULT_SETTINGS }).catch(() => {});
          }
          setSyncError(null);
          setLoading(false);
        },
        (err) => {
          setSyncError(`Sincronização pausada: ${err.message}`);
          setLoading(false);
        }
      );
      return () => unsub();
    }

    const saved = readLocalState();
    if (saved) {
      setAppointments(saved.appointments || []);
      setTransactions(saved.transactions || []);
      setAuditLogs(saved.auditLogs || []);
      setSettings({ ...DEFAULT_SETTINGS, ...(saved.settings || {}) });
    } else {
      const seed = createSeedData();
      setAppointments(seed.appointments);
      setTransactions(seed.transactions);
      setAuditLogs(seed.auditLogs);
      setSettings(DEFAULT_SETTINGS);
    }
    setLoading(false);
    return undefined;
  }, [user, isCloudMode]);

  const persist = useCallback(
    (nextState) => {
      if (isCloudMode) {
        const userDocRef = doc(db, 'users', user.uid, 'studio', 'state');
        setDoc(userDocRef, nextState, { merge: true }).catch((err) => {
          setSyncError(`Erro ao salvar na nuvem: ${err.message}`);
        });
      } else {
        try {
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(nextState));
        } catch {
          setSyncError('Armazenamento local cheio. Exporte um backup JSON.');
        }
      }
    },
    [isCloudMode, user]
  );

  const commit = useCallback(
    (partial, logTitle, logDetail = '') => {
      const nextLogs = logTitle
        ? [
            {
              id: `log-${Date.now()}`,
              timestamp: new Date().toISOString(),
              title: logTitle,
              detail: logDetail,
            },
            ...auditLogs,
          ].slice(0, 60)
        : auditLogs;

      const nextState = {
        appointments: partial.appointments ?? appointments,
        transactions: partial.transactions ?? transactions,
        settings: partial.settings ?? settings,
        auditLogs: nextLogs,
      };

      if (partial.appointments !== undefined) setAppointments(nextState.appointments);
      if (partial.transactions !== undefined) setTransactions(nextState.transactions);
      if (partial.settings !== undefined) setSettings(nextState.settings);
      if (logTitle) setAuditLogs(nextLogs);

      persist(nextState);
    },
    [appointments, transactions, settings, auditLogs, persist]
  );

  const pushUndo = useCallback((label, restoreFn) => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndoItem({ label, restoreFn });
    undoTimerRef.current = setTimeout(() => setUndoItem(null), 6500);
  }, []);

  const dismissUndo = useCallback(() => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndoItem(null);
  }, []);

  const saveAppointment = useCallback(
    (apt) => {
      const exists = appointments.some((a) => a.id === apt.id);
      const next = exists
        ? appointments.map((a) => (a.id === apt.id ? apt : a))
        : [{ ...apt, id: `apt-${Date.now()}` }, ...appointments];
      commit(
        { appointments: next },
        exists ? 'Agendamento atualizado' : 'Novo agendamento',
        `${apt.clientName} · ${(apt.services || []).join(', ')} (${formatBRL(apt.amount)})`
      );
    },
    [appointments, commit]
  );

  const toggleConfirmAppointment = useCallback(
    (aptId) => {
      const target = appointments.find((a) => a.id === aptId);
      if (!target) return;
      const nextStatus = target.status === 'confirmed' ? 'scheduled' : 'confirmed';
      const next = appointments.map((a) => (a.id === aptId ? { ...a, status: nextStatus } : a));
      commit(
        { appointments: next },
        nextStatus === 'confirmed' ? 'Horário confirmado' : 'Confirmação removida',
        `${target.clientName} · ${target.time}`
      );
    },
    [appointments, commit]
  );

  const deleteAppointment = useCallback(
    (aptId) => {
      const removed = appointments.find((a) => a.id === aptId);
      if (!removed) return;
      const prev = appointments;
      commit(
        { appointments: appointments.filter((a) => a.id !== aptId) },
        'Agendamento removido',
        `${removed.clientName} · ${removed.time}`
      );
      pushUndo(`Agendamento de ${removed.clientName} removido`, () => {
        commit({ appointments: prev }, 'Remoção desfeita', removed.clientName);
      });
    },
    [appointments, commit, pushUndo]
  );

  const completeAppointment = useCallback(
    (apt, paymentPayload) => {
      const prevAppointments = appointments;
      const prevTransactions = transactions;
      const newTx = {
        id: `tx-${Date.now()}`,
        clientName: apt.clientName,
        phone: apt.phone || '',
        services: apt.services || [],
        serviceDate: apt.date || todayISO(),
        time: apt.time || '',
        amount: Number(paymentPayload.amount ?? apt.amount) || 0,
        paymentStatus: paymentPayload.paymentStatus,
        paymentMethod: paymentPayload.paymentStatus === 'paid' ? paymentPayload.paymentMethod : null,
        paidDate: paymentPayload.paymentStatus === 'paid' ? paymentPayload.paidDate : null,
        dueDate: paymentPayload.dueDate || apt.date || todayISO(),
      };
      commit(
        {
          appointments: appointments.filter((a) => a.id !== apt.id),
          transactions: [newTx, ...transactions],
        },
        newTx.paymentStatus === 'paid' ? 'Atendimento faturado' : 'Lançado em A receber',
        `${apt.clientName} · ${formatBRL(newTx.amount)}${
          newTx.paymentMethod ? ` (${getPaymentLabel(newTx.paymentMethod)})` : ''
        }`
      );
      pushUndo(`Atendimento de ${apt.clientName} concluído`, () => {
        commit(
          { appointments: prevAppointments, transactions: prevTransactions },
          'Conclusão desfeita',
          apt.clientName
        );
      });
    },
    [appointments, transactions, commit, pushUndo]
  );

  const addDirectTransaction = useCallback(
    (tx) => {
      const record = { ...tx, id: `tx-${Date.now()}` };
      commit(
        { transactions: [record, ...transactions] },
        'Lançamento de atendimento',
        `${record.clientName} · ${(record.services || []).join(', ')} (${formatBRL(record.amount)})`
      );
    },
    [transactions, commit]
  );

  const settleTransaction = useCallback(
    (txId, { paymentMethod, paidDate, amount }) => {
      const target = transactions.find((t) => t.id === txId);
      if (!target) return;
      const prev = transactions;
      const finalAmount = amount ? Number(amount) : target.amount;
      const next = transactions.map((t) =>
        t.id === txId
          ? {
              ...t,
              amount: finalAmount,
              paymentStatus: 'paid',
              paymentMethod,
              paidDate: paidDate || todayISO(),
            }
          : t
      );
      commit(
        { transactions: next },
        'Baixa de pagamento',
        `${target.clientName} · ${formatBRL(finalAmount)} via ${getPaymentLabel(paymentMethod)}`
      );
      pushUndo(`Pagamento de ${target.clientName} registrado`, () => {
        commit({ transactions: prev }, 'Baixa desfeita', target.clientName);
      });
    },
    [transactions, commit, pushUndo]
  );

  const deleteTransaction = useCallback(
    (txId) => {
      const target = transactions.find((t) => t.id === txId);
      if (!target) return;
      const prev = transactions;
      commit(
        { transactions: transactions.filter((t) => t.id !== txId) },
        'Lançamento excluído',
        `${target.clientName} · ${formatBRL(target.amount)}`
      );
      pushUndo(`Lançamento de ${target.clientName} excluído`, () => {
        commit({ transactions: prev }, 'Exclusão desfeita', target.clientName);
      });
    },
    [transactions, commit, pushUndo]
  );

  const updateSettings = useCallback(
    (patch, logTitle, logDetail = '') => {
      commit({ settings: { ...settings, ...patch } }, logTitle, logDetail);
    },
    [settings, commit]
  );

  const loadSampleData = useCallback(() => {
    const seed = createSeedData();
    commit(
      { appointments: seed.appointments, transactions: seed.transactions },
      'Dados de exemplo restaurados',
      'Agenda e caixa preenchidos com exemplos'
    );
  }, [commit]);

  const clearAllData = useCallback(() => {
    commit(
      { appointments: [], transactions: [] },
      'Base limpa',
      'Todos os agendamentos e lançamentos foram removidos'
    );
  }, [commit]);

  const restoreBackupJSON = useCallback(
    (parsed) => {
      const count = (parsed.appointments?.length || 0) + (parsed.transactions?.length || 0);
      commit(
        {
          appointments: Array.isArray(parsed.appointments) ? parsed.appointments : [],
          transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
          settings: parsed.settings ? { ...DEFAULT_SETTINGS, ...parsed.settings } : settings,
        },
        'Backup JSON restaurado',
        `${count} registros carregados com sucesso`
      );
    },
    [commit, settings]
  );

  return {
    appointments,
    transactions,
    auditLogs,
    settings,
    loading,
    syncError,
    isCloudMode,
    undoItem,
    dismissUndo,
    saveAppointment,
    toggleConfirmAppointment,
    deleteAppointment,
    completeAppointment,
    addDirectTransaction,
    settleTransaction,
    deleteTransaction,
    updateSettings,
    loadSampleData,
    clearAllData,
    restoreBackupJSON,
  };
}

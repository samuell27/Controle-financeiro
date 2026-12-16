import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { auth, isFirebaseConfigured, onAuthStateChanged, signOut } from './lib/firebase';
import { useStudioStore } from './hooks/useStudioStore';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { AppShell } from './components/layout/AppShell';
import { AuthGate, PinLockScreen } from './components/layout/LockScreen';
import { AgendaView } from './components/views/AgendaView';
import { CashflowView } from './components/views/CashflowView';
import { ReceivablesView } from './components/views/ReceivablesView';
import { SettingsView } from './components/views/SettingsView';
import { AppointmentSheet } from './components/modals/AppointmentSheet';
import { PaymentSheet } from './components/modals/PaymentSheet';
import { UndoToast } from './components/ui/UndoToast';

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [activeTab, setActiveTab] = useState('cashflow');
  const [privacyMode, setPrivacyMode] = useState(false);
  const [locked, setLocked] = useState(false);

  const [entrySheet, setEntrySheet] = useState({
    open: false,
    mode: 'appointment',
    date: null,
    editing: null,
  });
  const [paymentSheet, setPaymentSheet] = useState({
    open: false,
    mode: 'settle',
    target: null,
  });

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return undefined;
    return onAuthStateChanged(auth, (fbUser) => {
      setUser(fbUser);
      setAuthReady(true);
    });
  }, []);

  const store = useStudioStore(user);

  useEffect(() => {
    if (!user || !store.settings.pinHash || !store.settings.autoLockMinutes || locked) {
      return undefined;
    }
    let timer = null;
    const ms = store.settings.autoLockMinutes * 60 * 1000;
    const reset = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setLocked(true), ms);
    };
    const events = ['pointerdown', 'keydown', 'scroll'];
    events.forEach((ev) => window.addEventListener(ev, reset, { passive: true }));
    reset();
    return () => {
      if (timer) clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, reset));
    };
  }, [user, store.settings.pinHash, store.settings.autoLockMinutes, locked]);

  const openPrimaryAction = useCallback(() => {
    const mode = activeTab === 'agenda' ? 'appointment' : 'transaction';
    setEntrySheet({ open: true, mode, date: null, editing: null });
  }, [activeTab]);

  const shortcuts = useMemo(
    () => ({
      n: openPrimaryAction,
      p: () => setPrivacyMode((v) => !v),
      l: () => {
        if (store.settings.pinHash) setLocked(true);
      },
    }),
    [openPrimaryAction, store.settings.pinHash]
  );

  useKeyboardShortcuts(shortcuts, !user || locked || entrySheet.open || paymentSheet.open);

  const pendingCount = useMemo(
    () => store.transactions.filter((t) => t.paymentStatus !== 'paid').length,
    [store.transactions]
  );

  if (!authReady) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center text-sm text-on-surface-variant">
        Verificando sessão…
      </div>
    );
  }

  if (!user) {
    return <AuthGate onLocalDemo={() => setUser({ uid: 'local-demo', isLocalDemo: true })} />;
  }

  if (locked && store.settings.pinHash) {
    return <PinLockScreen storedHash={store.settings.pinHash} onUnlock={() => setLocked(false)} />;
  }

  async function handleSignOut() {
    if (isFirebaseConfigured && auth && !user.isLocalDemo) {
      await signOut(auth);
    }
    setUser(null);
    setLocked(false);
  }

  return (
    <>
      <AppShell
        activeTab={activeTab}
        onTabChange={setActiveTab}
        privacyMode={privacyMode}
        onTogglePrivacy={() => setPrivacyMode((v) => !v)}
        hasPin={Boolean(store.settings.pinHash)}
        onLockNow={() => setLocked(true)}
        onPrimaryAction={openPrimaryAction}
        pendingCount={pendingCount}
        isCloudMode={store.isCloudMode}
      >
        {store.syncError && (
          <div
            role="alert"
            className="mb-4 px-4 py-3 rounded-md bg-atrasado-container text-atrasado text-sm font-medium"
          >
            {store.syncError}
          </div>
        )}

        {activeTab === 'agenda' && (
          <AgendaView
            appointments={store.appointments}
            privacyMode={privacyMode}
            onNewAppointment={(date) =>
              setEntrySheet({ open: true, mode: 'appointment', date, editing: null })
            }
            onEditAppointment={(apt) =>
              setEntrySheet({ open: true, mode: 'appointment', date: apt.date, editing: apt })
            }
            onToggleConfirm={store.toggleConfirmAppointment}
            onCompleteAppointment={(apt) =>
              setPaymentSheet({ open: true, mode: 'complete', target: apt })
            }
            onDeleteAppointment={store.deleteAppointment}
          />
        )}

        {activeTab === 'cashflow' && (
          <CashflowView
            transactions={store.transactions}
            privacyMode={privacyMode}
            onSettleTransaction={(tx) => setPaymentSheet({ open: true, mode: 'settle', target: tx })}
            onDeleteTransaction={store.deleteTransaction}
          />
        )}

        {activeTab === 'receivables' && (
          <ReceivablesView
            transactions={store.transactions}
            privacyMode={privacyMode}
            onSettleTransaction={(tx) => setPaymentSheet({ open: true, mode: 'settle', target: tx })}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            user={user}
            isCloudMode={store.isCloudMode}
            settings={store.settings}
            auditLogs={store.auditLogs}
            appointments={store.appointments}
            transactions={store.transactions}
            onUpdateSettings={store.updateSettings}
            onRestoreBackup={store.restoreBackupJSON}
            onLoadSampleData={store.loadSampleData}
            onClearAllData={store.clearAllData}
            onSignOut={handleSignOut}
          />
        )}
      </AppShell>

      <AppointmentSheet
        open={entrySheet.open}
        mode={entrySheet.mode}
        initialDate={entrySheet.date}
        editingItem={entrySheet.editing}
        servicesCatalog={store.settings.services}
        onClose={() => setEntrySheet((s) => ({ ...s, open: false }))}
        onSaveAppointment={store.saveAppointment}
        onSaveTransaction={store.addDirectTransaction}
      />

      <PaymentSheet
        open={paymentSheet.open}
        mode={paymentSheet.mode}
        target={paymentSheet.target}
        onClose={() => setPaymentSheet((s) => ({ ...s, open: false }))}
        onConfirm={(payload) => {
          if (paymentSheet.mode === 'complete') {
            store.completeAppointment(paymentSheet.target, payload);
          } else {
            store.settleTransaction(paymentSheet.target.id, payload);
          }
        }}
      />

      <UndoToast item={store.undoItem} onDismiss={store.dismissUndo} />
    </>
  );
}

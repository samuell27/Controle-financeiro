import React from 'react';
import { CalendarDays, Wallet, Banknote, Settings, Eye, EyeOff, Lock, Plus } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'agenda', label: 'Agenda', icon: CalendarDays },
  { id: 'cashflow', label: 'Caixa', icon: Wallet },
  { id: 'receivables', label: 'Receber', icon: Banknote },
  { id: 'settings', label: 'Ajustes', icon: Settings },
];

export function AppShell({
  activeTab,
  onTabChange,
  privacyMode,
  onTogglePrivacy,
  hasPin,
  onLockNow,
  onPrimaryAction,
  pendingCount,
  isCloudMode,
  children,
}) {
  const activeItem = NAV_ITEMS.find((i) => i.id === activeTab) || NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col lg:flex-row">
      {/* Desktop Sidebar — Stitch Layout */}
      <aside
        aria-label="Navegação principal"
        className="hidden lg:flex lg:flex-col lg:justify-between lg:w-64 lg:shrink-0 bg-surface-container border-r border-outline p-4 sticky top-0 h-screen"
      >
        <div className="flex flex-col gap-6">
          <div className="px-2 pt-1 flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span
                className="w-7 h-7 rounded-sm bg-primary text-on-primary inline-flex items-center justify-center font-bold text-[13px]"
                aria-hidden="true"
              >
                SU
              </span>
              <span className="text-[20px] font-semibold tracking-tight text-on-surface">
                Studio Unhas
              </span>
            </div>
            <div className="flex items-center gap-1.5 pl-9">
              <span
                role="status"
                aria-label={isCloudMode ? 'Nuvem sincronizada' : 'Modo local'}
                className="inline-block w-2 h-2 rounded-full bg-pago"
              />
              <span className="text-[12px] font-medium text-on-surface-variant">
                {isCloudMode ? 'Nuvem sincronizada' : 'Modo local'}
              </span>
            </div>
          </div>

          <nav aria-label="Menu lateral">
            <ul className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = item.id === activeTab;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-current={active ? 'page' : undefined}
                      onClick={() => onTabChange(item.id)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-md text-[15px] font-semibold transition-colors duration-150 ${
                        active
                          ? 'bg-framboesa-tint text-on-framboesa-tint'
                          : 'text-on-surface-variant hover:bg-surface-low hover:text-on-surface'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="w-5 h-5" strokeWidth={active ? 2.2 : 1.8} aria-hidden="true" />
                        <span>{item.label}</span>
                      </span>
                      {item.id === 'receivables' && pendingCount > 0 && (
                        <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-pendente-container text-pendente text-[12px] font-semibold tabular-nums">
                          {pendingCount}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <div className="pt-4 border-t border-outline px-2 flex flex-col gap-1.5 text-[12px] text-on-surface-variant">
          <span className="font-semibold text-on-surface">Atalhos</span>
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-surface-low border border-outline text-on-surface font-mono text-[11px]">
                N
              </kbd>{' '}
              Novo
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-surface-low border border-outline text-on-surface font-mono text-[11px]">
                P
              </kbd>{' '}
              Privacidade
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-surface-low border border-outline text-on-surface font-mono text-[11px]">
                L
              </kbd>{' '}
              Bloquear
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar (Frosted Glass Chrome Layer) */}
        <header className="sticky top-0 z-30 chrome-glass border-b border-outline pt-safe">
          <div className="max-w-[1040px] mx-auto px-4 lg:px-6 h-14 lg:h-16 flex items-center justify-between gap-3">
            <h1 className="text-[20px] lg:text-[24px] font-bold tracking-tight text-on-surface truncate">
              {activeItem.label}
            </h1>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onTogglePrivacy}
                aria-label={privacyMode ? 'Mostrar valores financeiros' : 'Ocultar valores financeiros'}
                aria-pressed={privacyMode}
                title={privacyMode ? 'Mostrar valores (P)' : 'Ocultar valores (P)'}
                className={`w-10 h-10 inline-flex items-center justify-center rounded-md transition-colors ${
                  privacyMode
                    ? 'bg-framboesa-tint text-on-framboesa-tint'
                    : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-low'
                }`}
              >
                {privacyMode ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>

              {hasPin && (
                <button
                  type="button"
                  onClick={onLockNow}
                  aria-label="Bloquear tela com PIN"
                  title="Bloquear com PIN (L)"
                  className="w-10 h-10 inline-flex items-center justify-center rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-low transition-colors"
                >
                  <Lock className="w-5 h-5" />
                </button>
              )}

              {activeTab !== 'settings' && (
                <button
                  type="button"
                  onClick={onPrimaryAction}
                  className="h-10 px-4 rounded-md bg-primary text-on-primary text-[14px] font-semibold inline-flex items-center gap-1.5 hover:opacity-95 active:scale-[0.98] transition-all"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Novo</span>
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-[1040px] w-full mx-auto px-4 lg:px-6 pt-5 pb-28 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Bottom Tab Bar (Mobile Only — 4 single-word tabs, Frosted Glass) */}
      <nav
        aria-label="Abas principais"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 chrome-glass border-t border-outline pb-safe"
      >
        <div className="grid grid-cols-4 max-w-lg mx-auto px-1 pt-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.id === activeTab;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onTabChange(item.id)}
                className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-md transition-colors ${
                  active ? 'text-primary' : 'text-on-surface-variant'
                }`}
              >
                <span className="relative">
                  <Icon className="w-[22px] h-[22px]" strokeWidth={active ? 2.3 : 1.8} aria-hidden="true" />
                  {item.id === 'receivables' && pendingCount > 0 && (
                    <span
                      aria-label={`${pendingCount} pendências`}
                      className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-pendente-container text-pendente border border-outline text-[10px] font-bold leading-4 text-center tabular-nums"
                    >
                      {pendingCount}
                    </span>
                  )}
                </span>
                <span className="text-[11px] font-semibold leading-tight">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

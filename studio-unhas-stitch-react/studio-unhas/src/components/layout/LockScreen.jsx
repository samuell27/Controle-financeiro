import React, { useState } from 'react';
import { Lock, ShieldCheck, Mail, KeyRound, Eye, EyeOff } from 'lucide-react';
import {
  auth,
  isFirebaseConfigured,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
} from '../../lib/firebase';
import { verifyPin } from '../../lib/security';

export function AuthGate({ onLocalDemo }) {
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!isFirebaseConfigured || !auth) {
      setError('Firebase não configurado no arquivo .env. Use o modo local para testar agora.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'signin') {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } else {
        await createUserWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (err) {
      setError(
        err.code === 'auth/invalid-credential'
          ? 'E-mail ou senha incorretos. Verifique os dados e tente novamente.'
          : err.code === 'auth/weak-password'
          ? 'Use uma senha com pelo menos 6 caracteres.'
          : `Não foi possível entrar (${err.code || 'erro de rede'}).`
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    setError('');
    if (!isFirebaseConfigured || !auth) {
      setError('Configure suas chaves do Firebase em .env para usar login com Google.');
      return;
    }
    setBusy(true);
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (err) {
      setError(`Falha no login com Google (${err.code || 'cancelado'}).`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-surface flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-surface-container hairline-card rounded-lg p-6 sm:p-8 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <span
            className="w-10 h-10 rounded-sm bg-primary text-on-primary inline-flex items-center justify-center font-bold text-sm tracking-tight shrink-0"
            aria-hidden="true"
          >
            SU
          </span>
          <div>
            <h1 className="text-[20px] font-semibold tracking-tight text-on-surface">Studio Unhas</h1>
            <p className="text-[13px] text-on-surface-variant">Agenda e controle de caixa real</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="auth-email" className="block text-[13px] font-semibold text-on-surface mb-1.5">
              E-mail
            </label>
            <div className="relative">
              <Mail
                className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@studiounhas.com.br"
                className="w-full min-h-[44px] pl-10 pr-3.5 rounded-md bg-surface-low border border-outline text-on-surface placeholder:text-on-surface-variant"
              />
            </div>
          </div>

          <div>
            <label htmlFor="auth-pass" className="block text-[13px] font-semibold text-on-surface mb-1.5">
              Senha
            </label>
            <div className="relative">
              <KeyRound
                className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id="auth-pass"
                type="password"
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Sua senha"
                className="w-full min-h-[44px] pl-10 pr-3.5 rounded-md bg-surface-low border border-outline text-on-surface placeholder:text-on-surface-variant"
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="text-[13px] text-atrasado bg-atrasado-container px-3.5 py-2.5 rounded-md">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[44px] rounded-md bg-primary text-on-primary font-semibold text-[15px] hover:opacity-95 transition-opacity disabled:opacity-60"
          >
            {busy ? 'Entrando…' : mode === 'signin' ? 'Entrar na conta' : 'Criar conta segura'}
          </button>
        </form>

        <div className="mt-4 flex flex-col gap-2.5">
          {isFirebaseConfigured && (
            <button
              type="button"
              onClick={handleGoogle}
              disabled={busy}
              className="w-full min-h-[44px] rounded-md bg-surface-low border border-outline text-on-surface font-semibold text-[14px] hover:bg-surface-high transition-colors"
            >
              Continuar com Google
            </button>
          )}

          <button
            type="button"
            onClick={onLocalDemo}
            className="w-full min-h-[44px] rounded-md bg-surface-container border border-outline text-on-surface font-semibold text-[14px] hover:bg-surface-low transition-colors"
          >
            {isFirebaseConfigured ? 'Explorar em modo local' : 'Abrir Studio em modo local'}
          </button>

          <button
            type="button"
            onClick={() => {
              setMode(mode === 'signin' ? 'signup' : 'signin');
              setError('');
            }}
            className="min-h-[40px] text-[13px] text-primary font-semibold hover:underline"
          >
            {mode === 'signin' ? 'Ainda não tem conta? Criar conta' : 'Já tem conta? Fazer login'}
          </button>
        </div>

        <div className="mt-5 pt-4 border-t border-outline flex items-center gap-2 text-[12px] text-on-surface-variant">
          <ShieldCheck className="w-4 h-4 text-pago shrink-0" aria-hidden="true" />
          <span>Seus dados financeiros ficam isolados por conta e protegidos com PIN opcional.</span>
        </div>
      </div>
    </main>
  );
}

export function PinLockScreen({ storedHash, onUnlock }) {
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');

  async function handleCheck(e) {
    e.preventDefault();
    const ok = await verifyPin(pin, storedHash);
    if (ok) {
      setPin('');
      setError('');
      onUnlock();
    } else {
      setError('PIN incorreto. Tente novamente.');
      setPin('');
    }
  }

  return (
    <main className="min-h-screen bg-surface flex flex-col items-center justify-center p-6">
      <section
        aria-labelledby="lock-title"
        className="w-full max-w-md rounded-lg bg-surface-container hairline-card p-6 sm:p-8 shadow-sm flex flex-col items-center text-center gap-5"
      >
        <div className="w-16 h-16 rounded-full bg-framboesa-tint text-on-framboesa-tint flex items-center justify-center">
          <Lock className="w-7 h-7" aria-hidden="true" />
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-[13px] font-semibold text-on-surface-variant">Studio Unhas</span>
          <h1 id="lock-title" className="text-[28px] leading-tight font-bold tracking-tight text-on-surface">
            Studio Bloqueado
          </h1>
          <p className="text-[15px] text-on-surface-variant">
            Digite seu PIN de 4 a 6 dígitos para acessar
          </p>
        </div>

        <form onSubmit={handleCheck} className="w-full flex flex-col gap-4">
          <div className="flex flex-col gap-1.5 text-left">
            <label htmlFor="unlock-pin" className="text-[13px] font-semibold text-on-surface-variant">
              PIN de segurança
            </label>
            <div className="relative flex items-center rounded-md bg-surface-low border border-outline px-3 py-2.5 focus-within:ring-2 focus-within:ring-primary">
              <input
                id="unlock-pin"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                pattern="[0-9]*"
                minLength={4}
                maxLength={6}
                autoFocus
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                placeholder="••••"
                autoComplete="one-time-code"
                className="w-full bg-transparent border-0 p-0 text-center tracking-[0.35em] text-[24px] font-bold text-on-surface tabular-nums focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPin((v) => !v)}
                aria-label={showPin ? 'Ocultar PIN' : 'Mostrar PIN'}
                className="text-on-surface-variant hover:text-on-surface ml-2 p-1"
              >
                {showPin ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-[13px] font-medium text-atrasado">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full min-h-[46px] rounded-md bg-primary text-on-primary text-[15px] font-semibold hover:opacity-95 transition-opacity"
          >
            Desbloquear
          </button>
        </form>

        <div className="pt-3 border-t border-outline w-full flex items-center justify-center gap-2 text-[12px] text-on-surface-variant">
          <ShieldCheck className="w-4 h-4 text-pago shrink-0" aria-hidden="true" />
          <span>Proteção local ativa com criptografia SHA-256</span>
        </div>
      </section>
    </main>
  );
}

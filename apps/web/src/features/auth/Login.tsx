// Login / cadastro (v14, docs/screens.md#login): form column and, from 768px, the brand panel on the right.
// With Google or Apple on, the e-mail form opens from "Entrar com e-mail". Creating an account from the anonymous user keeps its data
// (Supabase updateUser/linkIdentity, or the dev auth link).
import { AppleIcon, BackButton, Button, GoogleIcon, Input, toast, VehicleImage } from '@qr/ui';
import { useNavigate } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { env } from '../../env.ts';
import { auth, useAuth } from '../../lib/auth/store.ts';
import { AuthError, type AuthSession } from '../../lib/auth/types.ts';
import { clearQueryCache } from '../../lib/data/query.ts';
import { clearOutbox, refreshState } from '../../lib/data/sync.ts';
import { useAppModel } from '../../lib/model.ts';
import { goBack } from '../../lib/navigation.ts';

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

interface LoginProps {
  initialMode: 'signin' | 'signup';
  initialEmail?: string;
  /** Landing "Continuar com Google/Apple": starts that provider right away. */
  autoProvider?: 'google' | 'apple';
  /** Where to go after signing in ("/conta" when the landing asked for Premium). */
  afterAuth?: '/' | '/conta';
}

export function Login({ initialMode, initialEmail, autoProvider, afterAuth = '/' }: LoginProps) {
  const navigate = useNavigate();
  const m = useAppModel();
  const session = useAuth(s => s.session);
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState(initialEmail ?? '');
  const [pw, setPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const hasVehicle = m.vehicles.length > 0;
  const canClose = hasVehicle;
  const appleLogin = m.me?.flags.appleLogin ?? false;
  const signin = mode === 'signin';

  /** Signing in as another user: local data of the previous (anonymous) user is dropped. */
  const switchUser = async (previous: AuthSession | null, next: AuthSession) => {
    if (previous && previous.user.id !== next.user.id) {
      await clearOutbox(previous.user.id);
      await clearQueryCache();
    }
  };

  const finish = async (next: AuthSession, kind: 'signin' | 'signup') => {
    await refreshState({ full: true });
    const displayName = capitalize(next.user.name ?? next.user.email?.split('@')[0] ?? '');
    if (kind === 'signin') toast(`Bem-vindo de volta, ${displayName}`);
    else toast(hasVehicle ? 'Conta criada · registros salvos' : 'Conta criada · agora cadastre seu veículo');
    void navigate({ to: afterAuth, replace: true });
  };

  const submit = async () => {
    if (mode === 'signup' && !name.trim()) return toast('Informe seu nome', 'err');
    if (!EMAIL.test(email)) return toast('E-mail inválido. Confira e tente de novo', 'err');
    if (pw.length < 6) return toast('A senha precisa ter pelo menos 6 caracteres', 'err');
    setBusy(true);
    try {
      const previous = useAuth.getState().session;
      if (signin) {
        const next = await auth.signIn({ email, password: pw });
        await switchUser(previous, next);
        await finish(next, 'signin');
      } else {
        const next = await auth.signUp({ name: name.trim(), email, password: pw });
        await switchUser(previous, next);
        await finish(next, 'signup');
      }
    } catch (err) {
      toast(err instanceof AuthError ? err.message : 'Não foi possível entrar agora. Tente de novo.', 'err');
    } finally {
      setBusy(false);
    }
  };

  const forgot = async () => {
    if (!EMAIL.test(email)) return toast('Digite seu e-mail para recuperar a senha', 'err');
    try {
      await auth.resetPassword(email);
      toast(`Enviamos um link para ${email}`);
    } catch (err) {
      toast(err instanceof AuthError ? err.message : 'Não foi possível enviar agora. Tente de novo.', 'err');
    }
  };

  const social = async (provider: 'google' | 'apple') => {
    try {
      const previous = useAuth.getState().session;
      const res = await auth.signInWithProvider(provider);
      if (res === 'redirect') return;
      await switchUser(previous, res);
      await finish(res, mode);
    } catch (err) {
      toast(err instanceof AuthError ? err.message : 'Não foi possível entrar agora. Tente de novo.', 'err');
    }
  };

  const autoStarted = useRef(false);
  useEffect(() => {
    if (!autoProvider || autoStarted.current) return;
    if (autoProvider === 'apple' ? !appleLogin : !env.googleLogin) return;
    autoStarted.current = true;
    void social(autoProvider);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoProvider, appleLogin]);

  const skip = async () => {
    if (hasVehicle) return goBack(navigate, '/');
    try {
      if (!session) await auth.signInAnonymously();
      void navigate({ to: '/onboarding', search: { modo: 'primeiro' } });
    } catch (err) {
      toast(err instanceof AuthError ? err.message : 'Sem conexão. Tente de novo quando a rede voltar.', 'err');
    }
  };

  const social2 = env.googleLogin || appleLogin;
  const form = (
    <form
      className="flex w-full flex-col gap-2.5 text-left"
      onSubmit={e => {
        e.preventDefault();
        void submit();
      }}
    >
      {!signin ? (
        <Input
          variant="filled"
          placeholder="Nome"
          aria-label="Nome"
          autoComplete="given-name"
          value={name}
          onChange={e => setName(e.target.value)}
        />
      ) : null}
      <Input
        variant="filled"
        type="email"
        placeholder="E-mail"
        aria-label="E-mail"
        autoComplete="email"
        value={email}
        onChange={e => setEmail(e.target.value.trim())}
      />
      <div className="relative">
        <Input
          variant="filled"
          type={showPw ? 'text' : 'password'}
          placeholder="Senha"
          aria-label="Senha"
          autoComplete={signin ? 'current-password' : 'new-password'}
          className="pr-[84px]!"
          value={pw}
          onChange={e => setPw(e.target.value)}
        />
        <button
          type="button"
          onClick={() => setShowPw(s => !s)}
          className="absolute top-1.5 right-1.5 h-10 border-0 bg-transparent px-3 text-[14px] font-semibold"
        >
          {showPw ? 'Ocultar' : 'Mostrar'}
        </button>
      </div>
      <Button type="submit" block loading={busy} className="mt-1.5">
        {signin ? 'Entrar' : 'Criar conta'}
      </Button>
      {signin ? (
        <button
          type="button"
          onClick={() => void forgot()}
          className="self-center border-0 bg-transparent p-2 text-[14px] font-semibold"
        >
          Esqueceu a senha?
        </button>
      ) : null}
    </form>
  );
  const soft =
    'flex h-12 w-full items-center justify-center gap-2 rounded-10 border-0 bg-page font-semibold hover:bg-line-soft';
  const socialButtons = (
    <>
      {env.googleLogin ? (
        <button type="button" className={soft} onClick={() => void social('google')}>
          <GoogleIcon />
          Continuar com Google
        </button>
      ) : null}
      {appleLogin ? (
        <button type="button" className={soft} onClick={() => void social('apple')}>
          <AppleIcon />
          Continuar com Apple
        </button>
      ) : null}
    </>
  );

  return (
    <div className="fixed inset-0 z-25 grid overflow-y-auto bg-white tablet:grid-cols-2">
      <div className="relative flex items-center justify-center px-8 py-12">
        {canClose ? (
          <BackButton label="Fechar" className="absolute top-[18px] left-6" onClick={() => goBack(navigate, '/')} />
        ) : null}
        <div className="flex w-full max-w-[420px] flex-col items-center gap-[22px] text-center">
          <img src="/brand/logo-horizontal.webp" alt="QueroRevisar" className="h-[34px] w-auto" />
          <div>
            <h1 className="m-0 text-[28px] font-semibold tracking-[-0.02em]">
              {signin ? 'Bem-vindo de volta' : 'Criar conta'}
            </h1>
            <div className="mt-1 text-[15px] text-muted">
              {signin ? 'Seu carro continua de onde você parou.' : 'Crie sua conta e nunca mais esqueça uma troca'}
            </div>
          </div>
          {social2 && !emailOpen && signin ? (
            <div className="flex w-full flex-col gap-2">
              {socialButtons}
              <button type="button" className={soft} onClick={() => setEmailOpen(true)}>
                Entrar com e-mail
              </button>
            </div>
          ) : (
            <>
              {form}
              {/* Creating an account: the social logins stay next to the form (they keep the anonymous data). */}
              {social2 && !signin ? (
                <>
                  <div
                    aria-hidden="true"
                    className="flex w-full items-center gap-[14px] text-[13px] font-semibold text-muted"
                  >
                    <span className="h-px flex-1 bg-border" />
                    OU
                    <span className="h-px flex-1 bg-border" />
                  </div>
                  <div className="flex w-full flex-col gap-2">{socialButtons}</div>
                </>
              ) : null}
            </>
          )}
          <div className="text-[12.5px] text-pretty text-muted">
            Ao continuar, você aceita os <a href={`${env.landingUrl}/termos`}>Termos de Uso</a> e a{' '}
            <a href={`${env.landingUrl}/privacidade`}>Política de Privacidade</a>.
          </div>
          <div className="text-[14.5px]">
            {signin ? 'Não tem conta?' : 'Já tem conta?'}{' '}
            <button
              type="button"
              onClick={() => setMode(signin ? 'signup' : 'signin')}
              className="border-0 bg-transparent p-0 font-semibold text-primary underline"
            >
              {signin ? 'Criar conta' : 'Entrar'}
            </button>
          </div>
          <button
            type="button"
            onClick={() => void skip()}
            className="border-0 bg-transparent text-[14px] text-muted underline"
          >
            Continuar sem conta
          </button>
        </div>
      </div>
      <div className="relative hidden items-center justify-center overflow-hidden bg-primary-tint p-12 tablet:flex">
        <div className="flex max-w-[440px] flex-col items-center gap-7 text-center">
          <div className="relative flex h-[220px] w-[300px] items-center justify-center rounded-28 bg-white shadow-card-pick">
            <VehicleImage type="car" size={200} />
            <div className="absolute bottom-[26px] -left-9 rounded-14 bg-white px-3.5 py-2.5 text-left shadow-popover">
              <div className="text-[12px] text-muted">Óleo do motor</div>
              <div className="text-[14px] font-bold text-warn-fg">Faltam 1.180 km</div>
            </div>
            <div className="absolute top-[22px] -right-[30px] rounded-14 bg-white px-3.5 py-2.5 text-left shadow-popover">
              <div className="text-[12px] text-muted">Tabela FIPE</div>
              <div className="text-[14px] font-bold">R$ 112.480</div>
            </div>
          </div>
          <div>
            <div className="text-[28px] font-semibold tracking-[-0.02em] text-balance text-primary-strong">
              Seu carro em dia, sem planilha
            </div>
            <div className="mt-2 text-[15px] text-pretty text-primary-strong">
              O app acompanha cada item pelo plano do fabricante e avisa antes de vencer.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import flappyTitle from '../assets/sprites/flappy-bird.png';
import swooshSound from '../assets/sounds/swoosh.ogg';
import { useAuth } from '../context/AuthContext';

const loginSchema = z.object({
  email: z.string().trim().email('Informe um e-mail válido.'),
  password: z.string().min(6, 'A senha deve ter pelo menos 6 caracteres.')
});

const signUpSchema = loginSchema.extend({
  displayName: z.string().trim()
    .min(2, 'O nome deve ter pelo menos 2 caracteres.')
    .max(24, 'O nome deve ter no máximo 24 caracteres.')
});

export default function Auth({ mode: initialMode = 'login' }) {
  const { signIn, signUp, pendingScore } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState(initialMode);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const isSignUp = mode === 'signup';

  const playSound = () => {
    const audio = new Audio(swooshSound);
    audio.play().catch(() => {});
  };

  const handleModeChange = (nextMode) => {
    playSound();
    setMode(nextMode);
    setFieldErrors({});
    setErrorMessage('');
    setSuccessMessage('');
    setPassword('');
    navigate(nextMode === 'signup' ? '/cadastro' : '/login');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    setFieldErrors({});
    setErrorMessage('');
    setSuccessMessage('');

    const values = {
      email: email.trim().toLowerCase(),
      password,
      ...(isSignUp ? { displayName: displayName.trim() } : {})
    };
    const validation = (isSignUp ? signUpSchema : loginSchema).safeParse(values);

    if (!validation.success) {
      const errors = {};
      validation.error.issues.forEach((issue) => {
        const field = issue.path[0];
        if (field && !errors[field]) errors[field] = issue.message;
      });
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);
    try {
      const result = isSignUp
        ? await signUp(values.email, values.password, values.displayName)
        : await signIn(values.email, values.password);

      if (result.error) {
        const message = result.error.message || '';
        if (message.toLowerCase().includes('invalid login credentials')) {
          setErrorMessage('E-mail ou senha incorretos.');
        } else if (message.toLowerCase().includes('email not confirmed')) {
          setErrorMessage('Confirme seu e-mail antes de entrar.');
        } else if (message.toLowerCase().includes('already registered')) {
          setErrorMessage('Este e-mail já possui uma conta. Faça login.');
        } else if (message.toLowerCase().includes('password')) {
          setErrorMessage('A senha não atende aos requisitos configurados.');
        } else {
          setErrorMessage(message || 'Não foi possível concluir a operação.');
        }
        return;
      }

      
      if (isSignUp && !result.data.session) {
        setSuccessMessage(
          'Cadastro realizado! Abra o link de confirmação em OUTRA ABA, sem fechar esta página. Depois, volte para esta aba: sua pontuação pendente será enviada automaticamente quando a sessão for reconhecida.'
        );
      } else {
        navigate('/conta');
      }

    } catch (error) {
      console.error('Erro na autenticação:', error);
      setErrorMessage('Ocorreu um erro inesperado. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-dvh w-full flex items-center justify-center bg-black px-4 py-8">
      <style>{`
        .auth-panel { width: 100%; max-width: 390px; background: #fff0b8; border: 5px solid #593324; border-radius: 9px; padding: 25px 22px 24px; box-shadow: 0 8px 0 #352018, inset 0 0 0 4px #f8d88d, inset 0 0 0 7px #d89c54; }
        .auth-title { color: #593324; font-family: monospace; font-weight: 1000; letter-spacing: 1px; text-align: center; text-shadow: 1px 1px #e0b875; }
        .auth-label { display: block; margin: 16px 0 6px; color: #482b20; font-family: monospace; font-size: 13px; font-weight: 900; }
        .auth-input { width: 100%; height: 44px; padding: 0 12px; border: 3px solid #51332e; border-radius: 6px; outline: none; background: #fffafa; color: #493026; font-family: monospace; font-weight: 700; user-select: text; }
        .auth-input:focus { border-color: #168bc2; box-shadow: 0 0 0 2px #63d7ff; }
        .auth-submit { width: 100%; min-height: 48px; margin-top: 22px; border: 3px solid #33251f; border-radius: 7px; background: #18a9ec; color: white; box-shadow: 0 5px 0 #125b91, inset 0 0 0 3px #63d7ff; font-family: monospace; font-weight: 1000; text-shadow: 2px 2px #24517b; cursor: pointer; }
        .auth-submit:disabled { cursor: wait; opacity: .7; }
        .auth-switch { border: 0; background: transparent; color: #70401f; font-family: monospace; font-size: 12px; font-weight: 900; text-decoration: underline; cursor: pointer; }
      `}</style>

      <section className="auth-panel">
        <img src={flappyTitle} alt="Flappy Bird" className="mx-auto mb-3 w-[220px] max-w-full h-auto" />
        <h1 className="auth-title text-xl">{isSignUp ? 'CRIAR CONTA' : 'ENTRAR'}</h1>
        <p className="mt-2 text-center text-xs font-bold text-[#80502c]">
          {isSignUp ? 'Crie uma conta para salvar seu recorde no ranking.' : 'Entre para registrar suas pontuações e acessar sua conta.'}
        </p>
        {pendingScore !== null && (
          <p className="mt-3 text-center text-xs font-bold text-[#80502c]">
            Sua pontuação de {pendingScore} ponto(s) está aguardando autenticação.
          </p>
        )}

        <form onSubmit={handleSubmit} noValidate>
          {isSignUp && (
            <>
              <label className="auth-label" htmlFor="auth-name">NOME NO RANKING</label>
              <input
                id="auth-name"
                className="auth-input"
                type="text"
                autoComplete="nickname"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                placeholder="Como deseja aparecer?"
                maxLength={24}
                aria-invalid={Boolean(fieldErrors.displayName)}
                aria-describedby={fieldErrors.displayName ? 'auth-name-error' : undefined}
              />
              {fieldErrors.displayName && <p id="auth-name-error" className="mt-1 text-xs font-bold text-red-700">{fieldErrors.displayName}</p>}
            </>
          )}

          <label className="auth-label" htmlFor="auth-email">E-MAIL</label>
          <input
            id="auth-email" className="auth-input" type="email" autoComplete="email"
            value={email} onChange={(event) => setEmail(event.target.value)}
            placeholder="seuemail@exemplo.com" aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? 'auth-email-error' : undefined}
          />
          {fieldErrors.email && <p id="auth-email-error" className="mt-1 text-xs font-bold text-red-700">{fieldErrors.email}</p>}

          <label className="auth-label" htmlFor="auth-password">SENHA</label>
          <input
            id="auth-password" className="auth-input" type="password"
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            value={password} onChange={(event) => setPassword(event.target.value)}
            placeholder={isSignUp ? 'Mínimo de 6 caracteres' : 'Sua senha'}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? 'auth-password-error' : undefined}
          />
          {fieldErrors.password && <p id="auth-password-error" className="mt-1 text-xs font-bold text-red-700">{fieldErrors.password}</p>}

          {errorMessage && <p role="alert" className="mt-3 text-center text-xs font-bold text-red-700">{errorMessage}</p>}
          {successMessage && <p role="status" className="mt-3 text-center text-xs font-bold text-green-800">{successMessage}</p>}

          <button type="submit" className="auth-submit" disabled={isSubmitting}>
            {isSubmitting ? 'AGUARDE...' : isSignUp ? 'CRIAR CONTA' : 'ENTRAR NO JOGO'}
          </button>
        </form>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-1 text-center">
          <span className="text-xs font-bold text-[#80502c]">{isSignUp ? 'Já possui uma conta?' : 'Ainda não possui uma conta?'}</span>
          <button type="button" className="auth-switch" onClick={() => handleModeChange(isSignUp ? 'login' : 'signup')}>
            {isSignUp ? 'Fazer login' : 'Criar conta'}
          </button>
        </div>
        <button type="button" className="auth-switch block mx-auto mt-4" onClick={() => navigate('/')}>VOLTAR AO MENU</button>
      </section>
    </main>
  );
}

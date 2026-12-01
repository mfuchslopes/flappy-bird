import { useState } from 'react';
import flappyTitle from '../assets/sprites/flappy-bird.png';
import { useAuth } from '../context/AuthContext';
import swooshSound from '../assets/sounds/swoosh.ogg';

export default function Auth() {
  const { signIn, signUp } = useAuth();

  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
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
    setErrorMessage('');
    setSuccessMessage('');
    setPassword('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isSubmitting) return;

    setErrorMessage('');
    setSuccessMessage('');

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !password) {
      setErrorMessage('Preencha o e-mail e a senha.');
      return;
    }

    if (isSignUp && password.length < 6) {
      setErrorMessage('A senha deve ter pelo menos 6 caracteres.');
      return;
    }

    setIsSubmitting(true);

    try {
      const result = isSignUp
        ? await signUp(normalizedEmail, password)
        : await signIn(normalizedEmail, password);

      if (result.error) {
        const message = result.error.message || '';

        if (message.toLowerCase().includes('invalid login credentials')) {
          setErrorMessage('E-mail ou senha incorretos.');
        } else if (message.toLowerCase().includes('email not confirmed')) {
          setErrorMessage('Confirme seu e-mail antes de entrar.');
        } else if (message.toLowerCase().includes('password')) {
          setErrorMessage('A senha não atende aos requisitos configurados.');
        } else {
          setErrorMessage(message || 'Não foi possível concluir a operação.');
        }

        return;
      }

      if (isSignUp && !result.data.session) {
        setSuccessMessage(
          'Cadastro realizado! Confira sua caixa de entrada e confirme o e-mail para entrar.'
        );
      } else if (isSignUp) {
        setSuccessMessage('Conta criada. Entrando no jogo...');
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
        .auth-panel {
          width: 100%;
          max-width: 390px;
          background: #fff0b8;
          border: 5px solid #593324;
          border-radius: 9px;
          padding: 25px 22px 24px;
          box-shadow: 0 8px 0 #352018, inset 0 0 0 4px #f8d88d, inset 0 0 0 7px #d89c54;
        }

        .auth-title {
          color: #593324;
          font-family: monospace;
          font-weight: 1000;
          letter-spacing: 1px;
          text-align: center;
          text-shadow: 1px 1px #e0b875;
        }

        .auth-label {
          display: block;
          margin: 16px 0 6px;
          color: #482b20;
          font-family: monospace;
          font-size: 13px;
          font-weight: 900;
        }

        .auth-input {
          width: 100%;
          height: 44px;
          padding: 0 12px;
          border: 3px solid #51332e;
          border-radius: 6px;
          outline: none;
          background: #fffafa;
          color: #493026;
          font-family: monospace;
          font-weight: 700;
          user-select: text;
        }

        .auth-input:focus {
          border-color: #168bc2;
          box-shadow: 0 0 0 2px #63d7ff;
        }

        .auth-submit {
          width: 100%;
          min-height: 48px;
          margin-top: 22px;
          border: 3px solid #33251f;
          border-radius: 7px;
          background: #18a9ec;
          color: white;
          box-shadow: 0 5px 0 #125b91, inset 0 0 0 3px #63d7ff;
          font-family: monospace;
          font-weight: 1000;
          text-shadow: 2px 2px #24517b;
          cursor: pointer;
        }

        .auth-submit:disabled {
          cursor: wait;
          opacity: .7;
        }

        .auth-switch {
          border: 0;
          background: transparent;
          color: #70401f;
          font-family: monospace;
          font-size: 12px;
          font-weight: 900;
          text-decoration: underline;
          cursor: pointer;
        }
      `}</style>

      <section className="auth-panel">
        <img
          src={flappyTitle}
          alt="Flappy Bird"
          className="mx-auto mb-3 w-[220px] max-w-full h-auto"
        />

        <h1 className="auth-title text-xl">
          {isSignUp ? 'CRIAR CONTA' : 'ENTRAR'}
        </h1>

        <p className="mt-2 text-center text-xs font-bold text-[#80502c]">
          {isSignUp
            ? 'Crie uma conta para salvar suas partidas e preferências.'
            : 'Entre para continuar jogando e acessar suas pontuações.'}
        </p>

        <form onSubmit={handleSubmit}>
          <label className="auth-label" htmlFor="auth-email">
            E-MAIL
          </label>
          <input
            id="auth-email"
            className="auth-input"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="seuemail@exemplo.com"
            required
          />

          <label className="auth-label" htmlFor="auth-password">
            SENHA
          </label>
          <input
            id="auth-password"
            className="auth-input"
            type="password"
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={isSignUp ? 'Mínimo de 6 caracteres' : 'Sua senha'}
            minLength={6}
            required
          />

          {errorMessage && (
            <p role="alert" className="mt-3 text-center text-xs font-bold text-red-700">
              {errorMessage}
            </p>
          )}

          {successMessage && (
            <p role="status" className="mt-3 text-center text-xs font-bold text-green-800">
              {successMessage}
            </p>
          )}

          <button
            type="submit"
            className="auth-submit"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? 'AGUARDE...'
              : isSignUp
                ? 'CRIAR CONTA'
                : 'ENTRAR NO JOGO'}
          </button>
        </form>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-1 text-center">
          <span className="text-xs font-bold text-[#80502c]">
            {isSignUp ? 'Já possui uma conta?' : 'Ainda não possui uma conta?'}
          </span>
          <button
            type="button"
            className="auth-switch"
            onClick={() => handleModeChange(isSignUp ? 'login' : 'signup')}
          >
            {isSignUp ? 'Fazer login' : 'Criar conta'}
          </button>
        </div>
      </section>
    </main>
  );
}

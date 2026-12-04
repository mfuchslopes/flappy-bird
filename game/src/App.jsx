import { useEffect, useRef } from 'react';
import {
  BrowserRouter as Router,
  Navigate,
  Route,
  Routes,
  useLocation
} from 'react-router-dom';
import Home from './pages/Home';
import Game from './pages/Game';
import Ranking from './pages/Ranking';
import Auth from './pages/Auth';
import Account from './pages/Account';
import { AudioProvider } from './context/AudioContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { saveScore } from './services/scoreService';

function LoadingScreen() {
  return (
    <div className="min-h-dvh w-full flex items-center justify-center bg-black text-[#fff0b8] font-mono font-bold">
      CARREGANDO...
    </div>
  );
}


function PendingScoreSaver() {
  const {
    user,
    pendingScore,
    setPendingScoreStatus,
    clearPendingScore,
    pendingScoreAttempt
  } = useAuth();

  const savingPromiseRef = useRef(null);

  useEffect(() => {
    if (!user || pendingScore === null) return undefined;

    let active = true;

    const saveKey = `${user.id}:${pendingScore}`;

    // Evita duplicar a mesma gravação.
    // Uma nova pontuação ou usuário permite uma nova operação.
    if (savingPromiseRef.current?.key !== saveKey) {
      setPendingScoreStatus('Salvando sua pontuação no ranking...');

      savingPromiseRef.current = {
        key: saveKey,
        promise: saveScore(pendingScore)
      };
    }

    const currentSave = savingPromiseRef.current;

    currentSave.promise
      .then(({ record, position }) => {
        if (!active) return;

        if (savingPromiseRef.current?.key === saveKey) {
          savingPromiseRef.current = null;
        }

        setPendingScoreStatus(
          `Pontuação ${pendingScore} registrada. Seu recorde é ${record.score} ponto(s)${
            position ? `, na posição ${position}` : ''
          }.`
        );

        // Limpa somente depois da confirmação de sucesso do Supabase.
        clearPendingScore(pendingScore);
      })
      .catch((error) => {
        console.error(
          'Erro ao registrar pontuação pendente:',
          error
        );

        if (!active) return;

        if (savingPromiseRef.current?.key === saveKey) {
          savingPromiseRef.current = null;
        }

        setPendingScoreStatus(
          'Não foi possível salvar a pontuação. Tente novamente na sua conta.'
        );
      });

    return () => {
      active = false;
    };
  }, [
    user,
    pendingScore,
    pendingScoreAttempt,
    setPendingScoreStatus,
    clearPendingScore
  ]);

  return null;
}


function AppRoutes() {
  const { user, authLoading, profileLoading } = useAuth();
  const location = useLocation();

  if (authLoading || (user && profileLoading)) return <LoadingScreen />;

  return (
    <>
      <PendingScoreSaver />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/game" element={<Game />} />
        <Route path="/ranking" element={<Ranking />} />
        <Route
          path="/login"
          element={user ? <Navigate to="/conta" replace /> : <Auth key="login" mode="login" />}
        />
        <Route
          path="/cadastro"
          element={user ? <Navigate to="/conta" replace /> : <Auth key="signup" mode="signup" />}
        />
        <Route
          path="/conta"
          element={user ? <Account /> : <Navigate to="/login" replace state={{ from: location }} />}
        />
        <Route path="*" element={<div className="min-h-dvh flex items-center justify-center bg-black text-white p-6">Página não encontrada (Erro 404).</div>} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <AudioProvider>
          <AppRoutes />
        </AudioProvider>
      </AuthProvider>
    </Router>
  );
}

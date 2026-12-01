import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import Game from './pages/Game';
import Ranking from './pages/Ranking';
import Auth from './pages/Auth';

import { AudioProvider } from './context/AudioContext';
import { AuthProvider, useAuth } from './context/AuthContext';

function LoadingScreen() {
  return (
    <div className="min-h-dvh w-full flex items-center justify-center bg-black text-[#fff0b8] font-mono font-bold">
      CARREGANDO...
    </div>
  );
}


function AppRoutes() {
  const {
    user,
    authLoading,
    profileLoading,
    profileUserId
  } = useAuth();


  if (
    authLoading ||
    (user && (profileLoading || profileUserId !== user.id))
  ) {
    return <LoadingScreen />;
  }

  if (!user) {
    return <Auth />;
  }

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/game" element={<Game />} />
      <Route path="/ranking" element={<Ranking />} />
      <Route
        path="*"
        element={<div className="p-6 text-white">Página não encontrada (Erro 404)</div>}
      />
    </Routes>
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

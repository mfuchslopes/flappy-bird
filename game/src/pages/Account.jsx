import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Account() {
  const navigate = useNavigate();
  const { user, profile, signOut, pendingScore, pendingScoreStatus, retryPendingScore } = useAuth();

  const handleSignOut = async () => {
    const { error } = await signOut();
    if (error) {
      console.error('Erro ao encerrar a sessão:', error);
      return;
    }
    navigate('/');
  };

  return (
    <main className="min-h-dvh flex items-center justify-center bg-black px-4 py-8">
      <section className="w-full max-w-md rounded-lg border-[5px] border-[#593324] bg-[#fff0b8] p-6 text-center shadow-[0_8px_0_#352018,inset_0_0_0_4px_#f8d88d,inset_0_0_0_7px_#d89c54]">
        <h1 className="font-mono text-2xl font-black text-[#593324]">SUA CONTA</h1>
        <p className="mt-4 text-sm font-bold text-[#70401f]">Sessão autenticada</p>
        <p className="mt-2 text-lg font-black text-[#482b20]">{profile?.display_name || 'Jogador'}</p>
        <p className="mt-1 break-all text-xs text-[#80502c]">{user?.email}</p>
        {pendingScoreStatus && (
          <p role="status" className="mt-4 rounded border border-[#dca95f] p-3 text-sm font-bold text-[#70401f]">
            {pendingScoreStatus}
          </p>
        )}
        {pendingScore !== null && pendingScoreStatus.startsWith('Não foi possível') && (
          <button type="button" onClick={retryPendingScore} className="mt-2 font-mono text-xs font-black text-[#70401f] underline">TENTAR SALVAR NOVAMENTE</button>
        )}
        <div className="mt-6 flex flex-col gap-3">
          <button type="button" onClick={() => navigate('/')} className="rounded border-[3px] border-[#33251f] bg-[#18a9ec] px-4 py-3 font-mono font-black text-white shadow-[0_4px_0_#125b91]">VOLTAR AO JOGO</button>
          <button type="button" onClick={() => navigate('/ranking')} className="rounded border-[3px] border-[#51332e] bg-white px-4 py-3 font-mono font-black text-[#493026]">VER RANKING</button>
          <button type="button" onClick={handleSignOut} className="mt-2 font-mono text-sm font-black text-[#70401f] underline">SAIR DA CONTA</button>
        </div>
      </section>
    </main>
  );
}

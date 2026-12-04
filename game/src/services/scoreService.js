import { supabase } from '../lib/supabase';

// Todas as operações de leitura e gravação do ranking ficam neste serviço.
export async function getLeaderboard() {
  const pageSize = 500;
  let offset = 0;
  const leaderboard = [];

  while (true) {
    const { data, error } = await supabase
      .from('leaderboard')
      .select('user_id, display_name, score, created_at')
      .order('score', { ascending: false })
      .order('created_at', { ascending: true })
      .order('user_id', { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (error) throw error;
    leaderboard.push(...(data || []));
    if (!data || data.length < pageSize) break;
    offset += pageSize;
  }

  return leaderboard;
}

export async function saveScore(score) {
  if (!Number.isInteger(score) || score < 0 || score > 100) {
    throw new Error('A pontuação informada é inválida.');
  }

  const { data, error } = await supabase.rpc('save_score', { p_score: score });
  if (error) throw error;

  const record = Array.isArray(data) ? data[0] : data;
  if (!record) throw new Error('O Supabase não retornou o recorde atualizado.');

  const leaderboard = await getLeaderboard();
  const position = leaderboard.findIndex((item) => item.user_id === record.user_id) + 1;

  return {
    record,
    position: position > 0 ? position : null,
    leaderboard
  };
}

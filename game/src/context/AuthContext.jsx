/* eslint-disable react-refresh/only-export-components */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from 'react';

import { isSupabaseConfigured, supabase } from '../lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [guestPreferences, setGuestPreferences] = useState({ theme: 'dia', difficulty: 'medio' });
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);
  const [profileUserId, setProfileUserId] = useState(null);
  const [pendingScore, setPendingScore] = useState(null);
  const [pendingScoreStatus, setPendingScoreStatus] = useState('');
  const [pendingScoreAttempt, setPendingScoreAttempt] = useState(0);
  const profileLoading = Boolean(user && profileUserId !== user.id);
  const effectiveProfile = user ? profile : guestPreferences;

  // Recupera a sessão existente e acompanha login/logout.
  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;

    let isMounted = true;

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!isMounted) return;
      setUser(session?.user ?? null);

      if (!session?.user) {
        setProfile(null);
        setProfileUserId(null);
      }

      setAuthLoading(false);
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (!isMounted) return;
      if (error) console.error('Erro ao recuperar a sessão:', error);
      setUser(data.session?.user ?? null);
      if (!data.session?.user) {
        setProfile(null);
        setProfileUserId(null);
      }
      setAuthLoading(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Carrega as preferências e o nome público vinculados à conta autenticada.
  useEffect(() => {
    if (authLoading || !user) return undefined;

    let isMounted = true;

    async function loadProfile() {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, display_name, theme, difficulty')
        .eq('id', user.id)
        .maybeSingle();

      if (!isMounted) return;
      if (error) {
        console.error('Erro ao carregar o perfil:', error);
        setProfile(null);
      } else {
        setProfile(data);
      }
      setProfileUserId(user.id);
    }

    loadProfile();
    return () => { isMounted = false; };
  }, [user, authLoading]);

  const signIn = useCallback(async (email, password) => (
    supabase.auth.signInWithPassword({ email, password })
  ), []);

  const signUp = useCallback(async (email, password, displayName) => (
    supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/login`,
        data: { display_name: displayName }
      }
    })
  ), []);

  const signOut = useCallback(async () => supabase.auth.signOut(), []);

  // A pontuação de visitantes existe somente na memória desta aplicação.
  const keepPendingScore = useCallback((score) => {
    setPendingScore((currentScore) => (
      currentScore === null ? score : Math.max(currentScore, score)
    ));
    setPendingScoreStatus('');
  }, []);

  // Limpa somente a pontuação que acabou de ser salva.
  // Uma pontuação mais recente nunca será apagada por uma gravação anterior.
  const clearPendingScore = useCallback((savedScore) => {
    setPendingScore((currentScore) => (
      savedScore === undefined || currentScore === savedScore
        ? null
        : currentScore
    ));
  }, []);
  const retryPendingScore = useCallback(() => setPendingScoreAttempt((attempt) => attempt + 1), []);

  // Atualiza apenas as colunas de preferências permitidas pela aplicação.
  const updatePreferences = useCallback(async (updates) => {
    const allowedUpdates = {};
    if (updates.theme === 'dia' || updates.theme === 'noite') {
      allowedUpdates.theme = updates.theme;
    }
    if (['facil', 'medio', 'dificil'].includes(updates.difficulty)) {
      allowedUpdates.difficulty = updates.difficulty;
    }
    if (Object.keys(allowedUpdates).length === 0) {
      return { error: new Error('Nenhuma preferência válida foi informada.') };
    }

    if (!user) {
      setGuestPreferences((current) => ({ ...current, ...allowedUpdates }));
      return { error: null };
    }

    const { error } = await supabase
      .from('profiles')
      .update(allowedUpdates)
      .eq('id', user.id);

    if (error) return { error };
    setProfile((currentProfile) => ({
      ...(currentProfile ?? { id: user.id, display_name: 'Jogador', theme: 'dia', difficulty: 'medio' }),
      ...allowedUpdates
    }));
    return { error: null };
  }, [user]);

  const value = useMemo(() => ({
    user,
    profile: effectiveProfile,
    authLoading,
    profileLoading,
    profileUserId,
    pendingScore,
    pendingScoreStatus,
    pendingScoreAttempt,
    setPendingScoreStatus,
    retryPendingScore,
    keepPendingScore,
    clearPendingScore,
    signIn,
    signUp,
    signOut,
    updatePreferences
  }), [
    user, effectiveProfile, authLoading, profileLoading, profileUserId,
    pendingScore, pendingScoreStatus, pendingScoreAttempt, keepPendingScore, clearPendingScore, retryPendingScore,
    signIn, signUp, signOut, updatePreferences
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth deve ser usado dentro de AuthProvider.');
  return context;
}

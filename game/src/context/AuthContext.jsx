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
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);
  const [profileUserId, setProfileUserId] = useState(null);
  const profileLoading = Boolean(user && profileUserId !== user.id);

  // Recupera a sessão existente e acompanha login/logout.
  useEffect(() => {
    if (!isSupabaseConfigured) {
      return undefined;
    }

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

      if (error) {
        console.error('Erro ao recuperar a sessão:', error);
      }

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

  // Carrega as preferências vinculadas à conta autenticada.
  useEffect(() => {
    if (authLoading || !user) return undefined;

    let isMounted = true;

    async function loadProfile() {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, theme, difficulty')
        .eq('id', user.id)
        .maybeSingle();

      if (!isMounted) return;

      if (error) {
        console.error('Erro ao carregar as preferências:', error);
        setProfile(null);
      } else {
        setProfile(data);
      }

      setProfileUserId(user.id);
    }

    loadProfile();

    return () => {
      isMounted = false;
    };
  }, [user, authLoading]);

  const signIn = useCallback(async (email, password) => {
    return supabase.auth.signInWithPassword({
      email,
      password
    });
  }, []);

  const signUp = useCallback(async (email, password) => {
    return supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: window.location.origin
      }
    });
  }, []);

  const signOut = useCallback(async () => {
    return supabase.auth.signOut();
  }, []);

  // Atualiza apenas as colunas de preferências permitidas pela aplicação.
  const updatePreferences = useCallback(async (updates) => {
    if (!user) {
      return { error: new Error('Nenhum usuário autenticado.') };
    }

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

    const { error } = await supabase
      .from('profiles')
      .update(allowedUpdates)
      .eq('id', user.id)
      .select('id')
      .single();

    if (error) {
      return { error };
    }

    setProfile((currentProfile) => ({
      ...(currentProfile ?? { id: user.id, theme: 'dia', difficulty: 'medio' }),
      ...allowedUpdates
    }));

    return { error: null };
  }, [user]);

  const value = useMemo(() => ({
    user,
    profile,
    authLoading,
    profileLoading,
    profileUserId,
    signIn,
    signUp,
    signOut,
    updatePreferences
  }), [
    user,
    profile,
    authLoading,
    profileLoading,
    profileUserId,
    signIn,
    signUp,
    signOut,
    updatePreferences
  ]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider.');
  }

  return context;
}

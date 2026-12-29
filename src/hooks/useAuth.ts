import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchCurrentUser, loginUser, logoutUser, registerUser, removeProfilePhoto, saveProfilePhoto, type AuthUserDto } from '../services/api';

const AUTH_KEY = ['auth', 'me'];

export function useAuth() {
  const queryClient = useQueryClient();
  const setUser = (user: AuthUserDto | null) => queryClient.setQueryData(AUTH_KEY, user);

  const { data, isPending } = useQuery({
    queryKey: AUTH_KEY,
    queryFn: fetchCurrentUser,
    staleTime: 30_000,
    // Picks up a sign-in or sign-out made in another tab.
    refetchOnWindowFocus: 'always',
  });

  const login = useMutation({ mutationFn: loginUser, onSuccess: setUser });
  const register = useMutation({ mutationFn: registerUser, onSuccess: setUser });
  const logout = useMutation({ mutationFn: logoutUser, onSuccess: () => setUser(null) });

  const savePhoto = useMutation({ mutationFn: saveProfilePhoto, onSuccess: setUser });
  const removePhoto = useMutation({ mutationFn: removeProfilePhoto, onSuccess: setUser });

  return { user: data ?? null, isLoading: isPending, login, register, logout, savePhoto, removePhoto };
}

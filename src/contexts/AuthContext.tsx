// src/contexts/AuthContext.tsx
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, AuthState, LoginCredentials, SignupCredentials, ForgotPasswordData, EmailOtpCredentials } from '../types/auth';
import { authService } from '../services/authService';
import { supabase } from '../lib/supabaseClient';
import { trackOnce } from '../services/funnel';

interface AuthContextType extends AuthState {
  login: (credentials: LoginCredentials) => Promise<void>;
  signup: (credentials: SignupCredentials) => Promise<{ needsVerification: boolean; email: string }>;
  verifyEmailOtp: (credentials: EmailOtpCredentials) => Promise<void>;
  logout: () => Promise<void>;
  forgotPassword: (data: ForgotPasswordData) => Promise<void>;
  resetPassword: (newPassword: string) => Promise<void>;
  refreshSession: () => Promise<void>;
  revalidateUserSession: () => Promise<void>;
  markProfilePromptSeen: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === null) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    isAuthenticated: false,
    isLoading: true, // Start as loading
  });

  const refreshSession = async () => {
    try {
      const { data, error } = await supabase.auth.refreshSession();
      if (error) {
        console.error('AuthContext: Session refresh error:', error);
        throw error;
      }
      console.log('AuthContext: ✅ Session refreshed successfully');
      return data;
    } catch (error) {
      console.error('AuthContext: Failed to refresh session:', error);
      throw error;
    }
  };

  const revalidateUserSession = async () => {
    try {
      console.log('AuthContext: Revalidating user session...');
      // This method will now fetch the full profile directly
      const user = await authService.getCurrentUser(); // This method is now streamlined in authService
      console.log('AuthContext: User revalidated. User:', user ? user.id : 'none');
      setAuthState(prev => ({
        ...prev,
        user,
        isAuthenticated: !!user,
        isLoading: false, // Ensure isLoading is false after revalidation
      }));
    } catch (error) {
      console.error('AuthContext: Error revalidating user session:', error);
      setAuthState(prev => ({ ...prev, isLoading: false })); // Ensure isLoading is false on error
    }
  };

  useEffect(() => {
    let mounted = true;
    let initialLoadProcessed = false; // Flag to ensure isLoading is set to false only once initially

    // Use onAuthStateChange to handle all auth state transitions, including initial load
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!mounted) return;
        console.log('AuthContext: Auth state changed event:', event, 'Session:', session ? session.user?.id : 'none');

        // This block ensures isLoading is set to false after the very first auth state check
        if (!initialLoadProcessed) {
          setAuthState(prev => ({ ...prev, isLoading: false }));
          initialLoadProcessed = true;
        }

        // FIXED: Handle PASSWORD_RECOVERY event specifically
        if (event === 'PASSWORD_RECOVERY' && session?.user) {
          console.log('AuthContext: PASSWORD_RECOVERY event detected. Session established for password reset.');
          // Don't set full auth state yet - just acknowledge the recovery session
          // The user will complete password reset on the reset page
          setAuthState(prev => ({
            ...prev,
            isLoading: false,
          }));
          return; // Exit early, don't treat this as full sign-in
        }

        // INITIAL_SESSION too: when the stored token had expired, supabase-js refreshes it
        // on load and emits TOKEN_REFRESHED + INITIAL_SESSION but no SIGNED_IN, which
        // left returning users looking signed out.
        if ((event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && session?.user) {
          try {
            // New account = created within the last 5 minutes.
            if (Date.now() - new Date(session.user.created_at).getTime() < 5 * 60 * 1000) trackOnce('signup');
            console.log('AuthContext: SIGNED_IN event. Setting basic user info and fetching full profile...');
            // Set basic user info immediately for faster UI update
            setAuthState(prev => ({
              ...prev,
              user: {
                id: session.user.id,
                name: session.user.email?.split('@')[0] || 'User', // Placeholder name
                email: session.user.email!,
                isVerified: session.user.email_confirmed_at !== null,
                createdAt: session.user.created_at || new Date().toISOString(),
                lastLogin: new Date().toISOString(),
                // Other fields will be undefined until full profile is fetched
              },
              isAuthenticated: true,
              isLoading: false,
            }));

            // Defer fetching the full profile to avoid blocking the main thread
            setTimeout(async () => {
              if (!mounted) return; // Check mounted status again inside setTimeout
              const fullProfile = await authService.fetchUserProfile(session.user.id);
              console.log('AuthContext: Full user profile fetched:', fullProfile ? fullProfile.full_name : 'none');
              console.log('AuthContext: User resume count from profile:', fullProfile?.resumes_created_count);

              setAuthState(prev => ({
                ...prev,
                user: prev.user ? {
                  ...prev.user, // Use existing basic user data
                  name: fullProfile?.full_name || prev.user?.name || 'User',
                  email: fullProfile?.email_address || prev.user?.email!,
                  phone: fullProfile?.phone || undefined,
                  linkedin: fullProfile?.linkedin_profile_url || undefined, // FIXED: Correct column name
                  github: fullProfile?.github_profile_url || undefined, // FIXED: Correct column name
                  username: fullProfile?.username || undefined,
                  referralCode: fullProfile?.referral_code || undefined,
                  // Ensure hasSeenProfilePrompt defaults to false if null/undefined
                  hasSeenProfilePrompt: fullProfile?.has_seen_profile_prompt ?? false,
                  resumesCreatedCount: fullProfile?.resumes_created_count ?? 0, // ADDED: Update with new field
                  role: fullProfile?.role || 'client', // NEW: Map role field
                  // NEW: Resume-related details
                  resumeHeadline: fullProfile?.resume_headline || undefined,
                  currentLocation: fullProfile?.current_location || undefined,
                  educationDetails: fullProfile?.education_details || undefined,
                  experienceDetails: fullProfile?.experience_details || undefined,
                  skillsDetails: fullProfile?.skills_details || undefined,
                  projectsDetails: fullProfile?.projects_details || undefined, // ADDED: Projects details
                  certificationsDetails: fullProfile?.certifications_details || undefined, // ADDED: Certifications details
                } : null,
                isAuthenticated: true,
                isLoading: false,
              }));
            }, 0); // Defer with setTimeout(0)
          } catch (error) {
            console.error('AuthContext: Error getting user after sign in:', error);
            setAuthState({
              user: null,
              isAuthenticated: false,
              isLoading: false,
            });
          }
        } else if (event === 'SIGNED_OUT') {
          console.log('AuthContext: SIGNED_OUT event.');
          setAuthState({
            user: null,
            isAuthenticated: false,
            isLoading: false,
          });
        } else if (event === 'TOKEN_REFRESHED' && session?.user) {
          console.log('AuthContext: ✅ Token refreshed automatically.');
          // No need to fetch current user again here, as the session is just refreshed
          setAuthState(prev => ({
            ...prev,
            isLoading: false,
          }));
        } else if (event === 'USER_UPDATED' && session?.user) {
          console.log('AuthContext: USER_UPDATED event. Revalidating user session...');
          revalidateUserSession(); // Revalidate to get updated user profile
        }
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
      console.log('AuthContext: AuthProvider unmounted. Cleaned up subscriptions.');
    };
  }, []); // Empty dependency array ensures this effect runs only once on mount

  const login = async (credentials: LoginCredentials) => {
    try {
      console.log('AuthContext: Requesting email OTP for login...');
      await authService.login(credentials);
      console.log('AuthContext: Login OTP request completed.');
    } catch (error) {
      console.error('AuthContext: Login failed:', error);
      setAuthState(prev => ({ ...prev, isLoading: false })); // Ensure loading is off on error
      throw error;
    }
  };

  const signup = async (credentials: SignupCredentials) => {
    try {
      console.log('AuthContext: Calling authService.signup...');
      const result = await authService.signup(credentials);
      console.log('AuthContext: authService.signup completed. Needs verification:', result.needsVerification);
      // The onAuthStateChange listener will pick up the SIGNED_IN event if auto-signed in
      if (result.needsVerification) {
        setAuthState(prev => ({ ...prev, isLoading: false })); // Ensure loading is off if verification is needed
      }
      return result;
    } catch (error) {
      console.error('AuthContext: Signup failed:', error);
      setAuthState(prev => ({ ...prev, isLoading: false })); // Ensure loading is off on error
      throw error;
    }
  };

  const verifyEmailOtp = async (credentials: EmailOtpCredentials) => {
    try {
      console.log('AuthContext: Verifying email OTP...');
      await authService.verifyEmailOtp(credentials);
      await revalidateUserSession();
      console.log('AuthContext: Email OTP verified.');
    } catch (error) {
      console.error('AuthContext: Email OTP verification failed:', error);
      setAuthState(prev => ({ ...prev, isLoading: false }));
      throw error;
    }
  };

  const logout = async () => { // Removed event parameter from here
    try {
      console.log('AuthContext: Initiating logout...');
      setAuthState({
        user: null,
        isAuthenticated: false,
        isLoading: true, // Set loading to true during logout process
      });
      await authService.logout(); // Added await here
      console.log('AuthContext: authService.logout completed.');
    } catch (error) {
      console.error('AuthContext: Logout error:', error);
    } finally {
      setAuthState({
        user: null,
        isAuthenticated: false,
        isLoading: false, // Ensure isLoading is false after logout attempt
      });
      console.log('AuthContext: Logout process finished.');
    }
  };

  const forgotPassword = async (data: ForgotPasswordData) => {
    console.log('AuthContext: Calling authService.forgotPassword...');
    await authService.forgotPassword(data.email); // FIX: Pass data.email instead of data
    console.log('AuthContext: authService.forgotPassword completed.');
  };

  const resetPassword = async (newPassword: string) => {
    console.log('AuthContext: Calling authService.resetPassword...');
    const { user, autoLoginSuccess } = await authService.resetPassword(newPassword);
    console.log('AuthContext: authService.resetPassword completed. Auto-login:', autoLoginSuccess);

    // If auto-login was successful, update the auth state
    if (autoLoginSuccess && user) {
      console.log('AuthContext: User automatically logged in after password reset.');
      setAuthState({
        user,
        isAuthenticated: true,
        isLoading: false,
      });
    }
  };

  const markProfilePromptSeen = async () => {
    if (!authState.user) return;
    console.log('AuthContext: Marking profile prompt as seen for user:', authState.user.id);
    try {
      await authService.markProfilePromptSeen(authState.user.id);
      setAuthState(prev => ({
        ...prev,
        user: prev.user ? { ...prev.user, hasSeenProfilePrompt: true } : null
      }));
      console.log('AuthContext: Profile prompt marked as seen.');
    } catch (error) {
      console.error('AuthContext: Error marking profile prompt as seen:', error);
    }
  };

  console.log('AuthContext: AuthProvider is rendering and providing context.'); // Added console.log

  const value: AuthContextType = {
    ...authState,
    login,
    signup,
    verifyEmailOtp,
    logout,
    forgotPassword,
    resetPassword,
    refreshSession,
    revalidateUserSession,
    markProfilePromptSeen,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

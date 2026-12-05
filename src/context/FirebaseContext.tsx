import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  authBusy: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutGoogle: () => Promise<void>;
  ensureProfileSynced: (targetUser?: User | null) => Promise<void>;
  clearAuthError: () => void;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);
const inflightProfileSync = new Map<string, Promise<void>>();

function syncUserProfile(user: User): Promise<void> {
  if (!user.emailVerified || !user.email) return Promise.resolve();

  const existingPromise = inflightProfileSync.get(user.uid);
  if (existingPromise) {
    return existingPromise;
  }

  const run = (async () => {
    const userPath = `users/${user.uid}`;
    const userRef = doc(db, 'users', user.uid);

    try {
      const existingSnap = await getDoc(userRef);
      const rawName = user.displayName?.trim() || user.email!.split('@')[0]?.trim() || 'Skybo User';
      const displayName = rawName.slice(0, 120);
      const email = user.email!.trim().slice(0, 200);
      const photoURL = (user.photoURL || '').trim().slice(0, 500);

      if (!existingSnap.exists()) {
        await setDoc(userRef, {
          uid: user.uid,
          displayName,
          email,
          photoURL,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(userRef, {
          displayName,
          email,
          photoURL,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, userPath);
    }
  })().finally(() => {
    inflightProfileSync.delete(user.uid);
  });

  inflightProfileSync.set(user.uid, run);
  return run;
}

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        void syncUserProfile(nextUser).catch((err) => {
          setAuthError(
            err instanceof Error
              ? 'Signed in, but could not sync profile right now.'
              : 'Profile sync paused.'
          );
        });
      }
    });
    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (result.user) {
        await syncUserProfile(result.user);
      }
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError(null);
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Browser blocked the Google sign in popup. Allow popups for this site and try again.');
      } else {
        setAuthError(
          err instanceof Error
            ? err.message
            : 'Google sign in failed. Please try again.'
        );
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const signOutGoogle = async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signOut(auth);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign out right now.');
    } finally {
      setAuthBusy(false);
    }
  };

  const ensureProfileSynced = async (targetUser?: User | null) => {
    const active = targetUser ?? auth.currentUser ?? user;
    if (active) {
      await syncUserProfile(active);
    }
  };

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        authBusy,
        authError,
        signInWithGoogle,
        signOutGoogle,
        ensureProfileSynced,
        clearAuthError: () => setAuthError(null),
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebase() {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider');
  }
  return ctx;
}

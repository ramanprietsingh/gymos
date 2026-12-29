import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// Canonical brand displayed across login buttons and auth UI.
// Note: Google's own OAuth popup header reads the App Name & logo from
// Google Cloud Console -> Google Auth Platform -> Branding (project gen-lang-client-0092816644).
export const APP_BRAND_NAME = 'GymOS by Akaal Innovations';

// CRITICAL: Pass firestoreDatabaseId explicitly; never fall back to (default)
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
auth.useDeviceLanguage();
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration. Firestore client is offline.');
      return false;
    }
    // Permission denied on default-deny test doc confirms server reachability
    return true;
  }
}

if (typeof window !== 'undefined') {
  void testConnection();
}

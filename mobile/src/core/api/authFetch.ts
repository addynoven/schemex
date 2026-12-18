import { firebaseAuth } from './firebase';

/**
 * fetch() that attaches the signed-in user's Firebase ID token as a Bearer token.
 * The backend verifies it and scopes every request to that user.
 */
export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  try {
    const token = await firebaseAuth.currentUser?.getIdToken();
    if (token && !headers.has('Authorization')) headers.set('Authorization', `Bearer ${token}`);
  } catch {
    // offline or signed out: send the request unauthenticated and let the server answer 401
  }
  return fetch(input, { ...init, headers });
}

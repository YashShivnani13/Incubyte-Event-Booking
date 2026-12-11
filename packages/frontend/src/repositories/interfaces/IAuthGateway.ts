export interface AuthIdentity {
  uid: string;
  email: string;
  displayName: string;
}

export interface IAuthGateway {
  getCurrentIdentity(): AuthIdentity | null;
  subscribeAuthState(listener: (identity: AuthIdentity | null) => void): () => void;
  registerWithEmail(displayName: string, email: string, password: string): Promise<AuthIdentity>;
  signInWithEmail(email: string, password: string): Promise<AuthIdentity>;
  signInWithGoogle(): Promise<AuthIdentity>;
  signOut(): Promise<void>;
}

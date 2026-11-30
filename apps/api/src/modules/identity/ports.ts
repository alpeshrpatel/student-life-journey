export interface SessionUser {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
}

export interface ResolvedSession {
  userId: string;
  sessionId: string;
  user: SessionUser;
}

/** Answers "who is calling?" for a request. Seam for swapping the auth provider (ADR-0005). */
export interface SessionResolver {
  resolve(headers: Headers): Promise<ResolvedSession | null>;
}

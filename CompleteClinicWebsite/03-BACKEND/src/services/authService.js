import { createHmac, timingSafeEqual } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { AppError } from '../utils/errors.js';

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  const digestA = createHmac('sha256', 'compare').update(left).digest();
  const digestB = createHmac('sha256', 'compare').update(right).digest();
  return timingSafeEqual(digestA, digestB) && left.length === right.length;
}

function base64url(value) {
  return Buffer.from(value).toString('base64url');
}

const DEMO_ACCESS_TTL = 2 * 60 * 60;
const DEMO_REFRESH_TTL = 7 * 24 * 60 * 60;

/**
 * Local-only auth for demo mode. Uses an HMAC-signed token and credentials from
 * environment variables. Production uses Supabase Auth (below).
 */
export function createDemoAuthService(cfg) {
  let password = cfg.demoAdmin.password;
  const profile = {
    id: '00000000-0000-4000-8000-000000000001',
    email: cfg.demoAdmin.email,
    full_name: 'Clinic Administrator',
    role: 'admin',
    is_active: true,
  };

  function signToken(type, ttlSeconds) {
    const now = Math.floor(Date.now() / 1000);
    const header = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payload = base64url(
      JSON.stringify({ sub: profile.id, email: profile.email, type, iat: now, exp: now + ttlSeconds }),
    );
    const signature = createHmac('sha256', cfg.demoAdmin.secret).update(`${header}.${payload}`).digest('base64url');
    return `${header}.${payload}.${signature}`;
  }

  function verify(token, expectedType) {
    const invalid = () => new AppError(401, 'Your session is invalid or has expired.');
    if (!token || typeof token !== 'string') throw invalid();
    const parts = token.split('.');
    if (parts.length !== 3) throw invalid();
    const [header, payload, signature] = parts;
    const expected = createHmac('sha256', cfg.demoAdmin.secret).update(`${header}.${payload}`).digest('base64url');
    const left = Buffer.from(signature);
    const right = Buffer.from(expected);
    if (left.length !== right.length || !timingSafeEqual(left, right)) throw invalid();
    let claims;
    try {
      claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    } catch {
      throw invalid();
    }
    if (claims.type !== expectedType) throw invalid();
    if (!claims.exp || claims.exp * 1000 <= Date.now()) throw invalid();
    return claims;
  }

  function issueSession() {
    return {
      access_token: signToken('access', DEMO_ACCESS_TTL),
      refresh_token: signToken('refresh', DEMO_REFRESH_TTL),
      token_type: 'bearer',
      expires_in: DEMO_ACCESS_TTL,
    };
  }

  return {
    mode: 'demo',

    async login(email, inputPassword) {
      if (!safeEqual(email.trim().toLowerCase(), profile.email) || !safeEqual(inputPassword, password)) {
        throw new AppError(401, 'Invalid email or password.');
      }
      return { session: issueSession(), profile: { ...profile } };
    },

    async refresh(refreshToken) {
      try {
        verify(refreshToken, 'refresh');
      } catch {
        throw new AppError(401, 'Your session has expired. Please sign in again.');
      }
      return { session: issueSession(), profile: { ...profile } };
    },

    async verifyToken(token) {
      verify(token, 'access');
      return { ...profile };
    },

    async logout() {
      return { success: true };
    },

    async changePassword(currentPassword, newPassword) {
      if (!safeEqual(currentPassword, password)) {
        throw new AppError(400, 'Current password is incorrect.');
      }
      password = newPassword;
      return { success: true };
    },

    async updateProfile(fullName) {
      profile.full_name = fullName;
      return { ...profile };
    },
  };
}

/**
 * Production auth: Supabase Auth checks the password, then the backend checks
 * admin_profiles for an active administrator before any admin action.
 */
export function createSupabaseAuthService(cfg) {
  const { url, anonKey, serviceRoleKey } = cfg.supabase;
  const service = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  const makeAnonClient = () =>
    createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });

  const profileColumns = 'id, email, full_name, role, is_active, created_at, updated_at';

  async function getActiveProfile(userId) {
    const { data, error } = await service
      .from('admin_profiles')
      .select(profileColumns)
      .eq('id', userId)
      .maybeSingle();
    if (error) {
      console.error('[auth] Could not read admin profile:', error.message);
      throw new AppError(500, 'Could not verify the administrator account.');
    }
    if (!data || !data.is_active) {
      throw new AppError(403, 'This account is not an active administrator.');
    }
    return data;
  }

  function toSession(session) {
    return {
      access_token: session.access_token,
      refresh_token: session.refresh_token,
      token_type: session.token_type || 'bearer',
      expires_in: session.expires_in,
      expires_at: session.expires_at,
    };
  }

  return {
    mode: 'supabase',

    async login(email, password) {
      const anon = makeAnonClient();
      const { data, error } = await anon.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error || !data?.session) {
        throw new AppError(401, 'Invalid email or password.');
      }
      try {
        const profile = await getActiveProfile(data.user.id);
        return { session: toSession(data.session), profile };
      } catch (errorToThrow) {
        // Do not leave a valid session behind for a non-admin account.
        await service.auth.admin.signOut(data.session.access_token, 'local').catch(() => {});
        throw errorToThrow;
      }
    },

    async refresh(refreshToken) {
      const anon = makeAnonClient();
      const { data, error } = await anon.auth.refreshSession({ refresh_token: refreshToken });
      if (error || !data?.session || !data?.user) {
        throw new AppError(401, 'Your session has expired. Please sign in again.');
      }
      const profile = await getActiveProfile(data.user.id);
      return { session: toSession(data.session), profile };
    },

    async verifyToken(token) {
      const { data, error } = await service.auth.getUser(token);
      if (error || !data?.user) {
        throw new AppError(401, 'Your session is invalid or has expired.');
      }
      return getActiveProfile(data.user.id);
    },

    async logout(token) {
      await service.auth.admin.signOut(token, 'local').catch(() => {});
      return { success: true };
    },

    async changePassword(currentPassword, newPassword, profile) {
      const anon = makeAnonClient();
      const { error: verifyError } = await anon.auth.signInWithPassword({
        email: profile.email,
        password: currentPassword,
      });
      if (verifyError) {
        throw new AppError(400, 'Current password is incorrect.');
      }
      const { error } = await service.auth.admin.updateUserById(profile.id, { password: newPassword });
      if (error) {
        console.error('[auth] Password update failed:', error.message);
        throw new AppError(400, error.message || 'Could not update the password.');
      }
      return { success: true };
    },

    async updateProfile(fullName, profile) {
      const { data, error } = await service
        .from('admin_profiles')
        .update({ full_name: fullName, updated_at: new Date().toISOString() })
        .eq('id', profile.id)
        .select(profileColumns)
        .single();
      if (error) {
        console.error('[auth] Profile update failed:', error.message);
        throw new AppError(500, 'Could not update the profile.');
      }
      return data;
    },
  };
}

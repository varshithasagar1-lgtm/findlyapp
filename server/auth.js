import { getSupabaseAdmin } from './db.js';

function getAdminEmailsAllowlist() {
  return (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Verifies the caller's Supabase JWT on the backend and checks admin authorization
 * against server-controlled sources ONLY (public.user_roles, app_metadata.role, or ADMIN_EMAILS).
 * Never trusts client-supplied role flags or user_metadata.
 */
export async function verifyAdminRequest(req) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) {
    return {
      authorized: false,
      statusCode: 401,
      reason: 'Authentication required. Please log in with an authorised admin account.',
    };
  }

  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    return {
      authorized: false,
      statusCode: 503,
      reason:
        'Secure admin verification requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY on the backend.',
    };
  }

  try {
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data?.user) {
      return {
        authorized: false,
        statusCode: 401,
        reason: 'Invalid or expired session token. Please log in again.',
      };
    }

    const user = data.user;
    const email = (user.email || '').toLowerCase();

    // 1. Check server-controlled app_metadata.role (cannot be modified by client SDK)
    if (user.app_metadata?.role === 'admin') {
      return { authorized: true, user, source: 'app_metadata' };
    }

    // 2. Check RLS-protected public.user_roles table via service_role
    const { data: roleRow } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .maybeSingle();

    if (roleRow?.role === 'admin') {
      return { authorized: true, user, source: 'user_roles' };
    }

    // 3. Check server-side ADMIN_EMAILS environment variable
    const allowlist = getAdminEmailsAllowlist();
    if (email && allowlist.includes(email)) {
      return { authorized: true, user, source: 'admin_emails' };
    }

    return {
      authorized: false,
      statusCode: 403,
      reason: `Access denied for ${user.email || 'this account'}. Admin privileges must be granted in Supabase user_roles, app_metadata.role, or server ADMIN_EMAILS.`,
    };
  } catch (err) {
    return {
      authorized: false,
      statusCode: 500,
      reason: err.message || 'Unable to verify admin permissions.',
    };
  }
}

export async function requireAdmin(req, res, next) {
  const result = await verifyAdminRequest(req);
  if (!result.authorized) {
    return res.status(result.statusCode).json({
      authorized: false,
      error: result.reason,
    });
  }
  req.adminUser = result.user;
  req.adminSource = result.source;
  return next();
}

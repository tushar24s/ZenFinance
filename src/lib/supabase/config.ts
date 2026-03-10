const PLACEHOLDER_PATTERNS = [
  /\byour[_-]?project[_-]?ref\b/i,
  /\bproject[_-]?ref\b/i,
  /\byour[_-]?supabase[_-]?url\b/i,
  /\byour[_-]?anon[_-]?key\b/i,
  /\byour[_-]?service[_-]?role[_-]?key\b/i,
  /\breplace[_-]?me\b/i,
  /\bchangeme\b/i,
];

function hasPlaceholder(value: string) {
  if (value.includes("<") || value.includes(">")) {
    return true;
  }

  return PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(value));
}

function sanitizeEnvValue(value: string | undefined) {
  if (!value) {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  const isSingleQuoted = trimmed.startsWith("'") && trimmed.endsWith("'");
  const isDoubleQuoted = trimmed.startsWith('"') && trimmed.endsWith('"');
  if (isSingleQuoted || isDoubleQuoted) {
    const unwrapped = trimmed.slice(1, -1).trim();
    return unwrapped || null;
  }

  return trimmed;
}

function normalizeSupabaseUrl(value: string | undefined) {
  const sanitized = sanitizeEnvValue(value);
  if (!sanitized) {
    return null;
  }

  if (hasPlaceholder(sanitized)) {
    return null;
  }

  try {
    const parsed = new URL(sanitized);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }

    return parsed.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

function normalizeKey(value: string | undefined) {
  const sanitized = sanitizeEnvValue(value);
  if (!sanitized) {
    return null;
  }

  if (hasPlaceholder(sanitized)) {
    return null;
  }

  return sanitized;
}

export const supabaseUrl = normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
export const supabaseAnonKey = normalizeKey(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
export const supabaseServiceRoleKey = normalizeKey(process.env.SUPABASE_SERVICE_ROLE_KEY);

export const hasPublicSupabaseConfig = Boolean(supabaseUrl && supabaseAnonKey);
export const hasAdminSupabaseConfig = Boolean(supabaseUrl && supabaseServiceRoleKey);

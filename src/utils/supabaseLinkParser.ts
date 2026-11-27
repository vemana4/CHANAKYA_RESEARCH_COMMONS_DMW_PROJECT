export interface ParsedSupabaseLink {
  accessToken?: string;
  tokenHash?: string;
  tokenType?: string;
  errorDescription?: string;
}

/**
 * Extracts Supabase access_token or token_hash from any redirected URL
 * (including failed http://localhost:3000/#access_token=... redirects)
 * or raw fragment/token strings pasted by the user.
 */
export function parseSupabaseRedirectOrToken(rawInput: string): ParsedSupabaseLink {
  const input = (rawInput || '').trim();
  if (!input) return {};

  // Handle raw JWT pasted directly (header.payload.signature)
  if (/^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(input)) {
    return { accessToken: input, tokenType: 'magiclink' };
  }

  let searchStr = '';
  let hashStr = '';

  if (input.includes('://') || input.startsWith('/')) {
    try {
      const url = new URL(input.startsWith('/') ? `https://placeholder.local${input}` : input);
      searchStr = url.search.replace(/^\?/, '');
      hashStr = url.hash.replace(/^#/, '');
    } catch {
      // Fall through to string splitting
    }
  }

  if (!searchStr && !hashStr) {
    const [, afterHash = ''] = input.split('#');
    const [beforeHash = ''] = input.split('#');
    const [, afterQ = ''] = beforeHash.split('?');
    hashStr = afterHash || (input.includes('access_token=') ? input.replace(/^#/, '') : '');
    searchStr = afterQ;
  }

  const hashParams = new URLSearchParams(hashStr);
  const queryParams = new URLSearchParams(searchStr);

  const errorDescription =
    hashParams.get('error_description') ||
    queryParams.get('error_description') ||
    hashParams.get('error') ||
    queryParams.get('error') ||
    undefined;

  const accessToken = hashParams.get('access_token') || queryParams.get('access_token') || undefined;
  const tokenHash =
    hashParams.get('token_hash') ||
    queryParams.get('token_hash') ||
    queryParams.get('token') ||
    undefined;
  const tokenType = hashParams.get('type') || queryParams.get('type') || 'magiclink';

  return {
    accessToken,
    tokenHash,
    tokenType,
    errorDescription: errorDescription ? decodeURIComponent(errorDescription.replace(/\+/g, ' ')) : undefined,
  };
}

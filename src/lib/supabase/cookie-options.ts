import type { NextRequest } from 'next/server';

type HeaderGetter = {
  get(name: string): string | null;
};

export function isHttpsFromHeaders(hdrs: HeaderGetter | null | undefined): boolean {
  if (!hdrs) return false;
  const forwardedProto = hdrs.get('x-forwarded-proto');
  if (forwardedProto) {
    return forwardedProto.split(',')[0].trim().toLowerCase() === 'https';
  }
  const origin = hdrs.get('origin');
  if (origin?.startsWith('https://')) return true;
  const referer = hdrs.get('referer');
  if (referer?.startsWith('https://')) return true;
  return false;
}

export function isHttpsFromRequest(request: NextRequest): boolean {
  if (request.nextUrl.protocol === 'https:') return true;
  return isHttpsFromHeaders(request.headers);
}

export function withIframeCookieOptions(
  options: Record<string, any> | undefined,
  isHttps: boolean
): Record<string, any> {
  if (isHttps) {
    return {
      ...options,
      sameSite: 'none',
      secure: true,
      partitioned: true,
    };
  }
  return {
    ...options,
    sameSite: options?.sameSite ?? 'lax',
    secure: false,
  };
}

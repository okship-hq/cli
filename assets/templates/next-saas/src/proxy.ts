import { NextResponse, type NextRequest } from 'next/server';

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const accept = req.headers.get('accept') ?? '';
  if (accept.includes('text/markdown') && pathname === '/') {
    const url = req.nextUrl.clone();
    url.pathname = '/llms.txt';
    return NextResponse.rewrite(url);
  }
  const res = NextResponse.next();
  if (pathname === '/') {
    res.headers.append('Link', '</llms.txt>; rel="alternate"; type="text/markdown"');
  }
  return res;
}

export const config = {
  matcher: ['/']
};

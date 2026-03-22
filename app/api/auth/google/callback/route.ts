import { NextRequest, NextResponse } from 'next/server';

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID!;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET!;
const REDIRECT_URI = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/auth/google/callback`;

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');

  if (!code) {
    return NextResponse.redirect(new URL('/login?error=no_code', req.url));
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: REDIRECT_URI,
        grant_type: 'authorization_code',
      }),
    });

    const tokens = await tokenRes.json();
    if (!tokens.access_token) {
      return NextResponse.redirect(new URL('/login?error=token_failed', req.url));
    }

    const profileRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });

    const profile = await profileRes.json();

    const userData = {
      id: profile.id || profile.email,
      email: profile.email,
      name: profile.name || profile.email?.split('@')[0] || 'User',
      image: profile.picture || '',
    };

    const response = NextResponse.redirect(new URL('/login?google=1', req.url));
    response.cookies.set('google_auth', JSON.stringify(userData), {
      httpOnly: false,
      secure: false,
      sameSite: 'lax',
      maxAge: 60,
      path: '/',
    });

    return response;
  } catch (err) {
    console.error('Google auth error:', err);
    return NextResponse.redirect(new URL('/login?error=auth_failed', req.url));
  }
}

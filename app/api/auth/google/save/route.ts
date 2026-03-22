import { NextRequest, NextResponse } from 'next/server';
import { upsertGoogleUser } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const data = await req.json();
    const user = upsertGoogleUser({
      id: data.id,
      email: data.email,
      name: data.name,
      image: data.image,
    });

    const response = NextResponse.json({ user: { id: user.id, username: user.username } });
    response.cookies.set('auth_user', JSON.stringify({ id: user.id, username: user.username }), {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 30,
      path: '/',
    });

    return response;
  } catch (err: any) {
    console.error('Save user error:', err);
    return NextResponse.json({ error: err?.message || 'Failed' }, { status: 500 });
  }
}

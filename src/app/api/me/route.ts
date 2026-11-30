import { NextResponse } from 'next/server';
import { getAuthenticatedUser, handleApiError } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const profile = await getAuthenticatedUser(req);
    return NextResponse.json({
      user: { full_name: profile.full_name, role: profile.role },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

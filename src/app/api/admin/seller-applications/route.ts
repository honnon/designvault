import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';

async function admin() {
  const user = await currentUser();
  return user?.role === 'admin' ? user : undefined;
}

export async function GET() {
  const user = await admin();
  if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  return NextResponse.json({ applications: store.getSellerApplications() });
}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const specialty = typeof body.specialty === 'string' ? body.specialty.trim() : '';
  if (!specialty) return NextResponse.json({ error: 'Vui lòng cung cấp chuyên môn thiết kế.' }, { status: 422 });
  try {
    const app = store.submitSellerApplication(user.id, {
      specialty,
      portfolioUrl: body.portfolioUrl,
      bio: body.bio,
    });
    return NextResponse.json({ application: app }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Error' }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  const adminUser = await admin();
  if (!adminUser) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const id = String(body.id);
  const status = body.status === 'approved' ? 'approved' : 'rejected';
  const app = store.reviewSellerApplication(id, status, adminUser.id, body.rejectionReason);
  return app
    ? NextResponse.json({ application: app })
    : NextResponse.json({ error: 'Application not found' }, { status: 404 });
}

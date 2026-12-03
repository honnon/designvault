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
  return NextResponse.json({ reports: store.getViolationReports() });
}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  if (!body.targetId || !body.targetType || !body.reason) {
    return NextResponse.json({ error: 'Thông tin báo cáo vi phạm không hợp lệ.' }, { status: 422 });
  }
  const report = store.createViolationReport(user.id, user.email, {
    targetType: body.targetType,
    targetId: body.targetId,
    targetTitle: body.targetTitle,
    reason: body.reason,
    details: body.details,
  });
  return NextResponse.json({ report }, { status: 201 });
}

export async function PATCH(request: Request) {
  const adminUser = await admin();
  if (!adminUser) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const id = String(body.id);
  const status = body.status === 'dismissed' ? 'dismissed' : 'resolved';
  const report = store.resolveViolationReport(id, status, adminUser.id, body.resolutionNote);
  return report
    ? NextResponse.json({ report })
    : NextResponse.json({ error: 'Report not found' }, { status: 404 });
}

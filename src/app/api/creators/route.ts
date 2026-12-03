import { NextResponse } from 'next/server';
import { store } from '@/server/store';
export async function GET() { return NextResponse.json({ creators: store.getCreatorProfiles() }); }

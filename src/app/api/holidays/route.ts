import { NextRequest, NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import { requireAuth, requireAdmin } from '@/lib/auth';
import Holiday from '@/models/Holiday';

export async function GET(request: NextRequest) {
    try {
        await requireAuth();
        await dbConnect();

        const { searchParams } = new URL(request.url);
        const all = searchParams.get('all');

        const query = all === '1' ? {} : { date: { $gte: (() => { const d = new Date(); d.setHours(0,0,0,0); return d; })() } };
        const holidays = await Holiday.find(query).sort({ date: 1 }).limit(100);

        return NextResponse.json({ holidays });
    } catch (error: any) {
        if (error.message === 'Authentication required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        console.error('Holidays GET error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    try {
        await requireAdmin();
        await dbConnect();

        const { name, date, type, description } = await request.json();

        if (!name || !date) {
            return NextResponse.json({ error: 'Name and date are required' }, { status: 400 });
        }

        const holiday = await Holiday.create({
            name,
            date: new Date(date),
            type: type || 'public',
            description,
        });

        return NextResponse.json({ holiday }, { status: 201 });
    } catch (error: any) {
        if (error.message === 'Authentication required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        if (error.message === 'Admin access required') {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }
        console.error('Holidays POST error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function DELETE(request: NextRequest) {
    try {
        await requireAdmin();
        await dbConnect();

        const { searchParams } = new URL(request.url);
        const id = searchParams.get('id');

        if (!id) {
            return NextResponse.json({ error: 'Holiday ID is required' }, { status: 400 });
        }

        const holiday = await Holiday.findByIdAndDelete(id);

        if (!holiday) {
            return NextResponse.json({ error: 'Holiday not found' }, { status: 404 });
        }

        return NextResponse.json({ message: 'Holiday deleted successfully' });
    } catch (error: any) {
        if (error.message === 'Authentication required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        if (error.message === 'Admin access required') {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }
        console.error('Holidays DELETE error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

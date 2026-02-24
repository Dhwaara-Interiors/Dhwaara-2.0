import { NextRequest, NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import { requireAuth } from '@/lib/auth';
import Task from '@/models/Task';

export async function POST(request: NextRequest) {
    try {
        const user = await requireAuth();
        await dbConnect();

        if (user.role !== 'admin') {
            return NextResponse.json({ error: 'Only admins can create tasks' }, { status: 403 });
        }

        const { title, description, assignedTo, priority, dueDate } = await request.json();

        if (!title || !assignedTo) {
            return NextResponse.json({ error: 'Title and assignee are required' }, { status: 400 });
        }

        const task = await Task.create({
            title,
            description: description || '',
            assignedTo,
            assignedBy: user.id,
            priority: priority || 'medium',
            dueDate: dueDate ? new Date(dueDate) : undefined,
        });

        const populated = await Task.findById(task._id)
            .populate('assignedTo', 'name email')
            .populate('assignedBy', 'name');

        return NextResponse.json({ task: populated }, { status: 201 });
    } catch (error: any) {
        if (error.message === 'Authentication required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        console.error('Task create error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function GET(request: NextRequest) {
    try {
        const user = await requireAuth();
        await dbConnect();

        const { searchParams } = new URL(request.url);
        const status = searchParams.get('status');
        const assignedTo = searchParams.get('assignedTo');

        let query: any = {};

        if (user.role !== 'admin') {
            // Employees see only tasks assigned to them
            query.assignedTo = user.id;
        } else if (assignedTo) {
            query.assignedTo = assignedTo;
        }

        if (status) query.status = status;

        const tasks = await Task.find(query)
            .sort({ createdAt: -1 })
            .populate('assignedTo', 'name email employeeId')
            .populate('assignedBy', 'name')
            .populate('comments.userId', 'name');

        return NextResponse.json({ tasks });
    } catch (error: any) {
        if (error.message === 'Authentication required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        console.error('Task list error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

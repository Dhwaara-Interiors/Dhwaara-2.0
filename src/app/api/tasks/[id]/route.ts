import { NextRequest, NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import { requireAuth } from '@/lib/auth';
import Task from '@/models/Task';

export async function PATCH(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const user = await requireAuth();
        await dbConnect();

        const { status, comment } = await request.json();

        const task = await Task.findById(params.id);
        if (!task) {
            return NextResponse.json({ error: 'Task not found' }, { status: 404 });
        }

        // Employees can only update tasks assigned to them
        if (user.role !== 'admin' && task.assignedTo.toString() !== user.id) {
            return NextResponse.json({ error: 'Access denied' }, { status: 403 });
        }

        if (status && ['todo', 'in-progress', 'in-review', 'done'].includes(status)) {
            task.status = status;
        }

        if (comment) {
            task.comments.push({
                userId: user.id as any,
                text: comment,
                createdAt: new Date(),
            });
        }

        await task.save();

        const updated = await Task.findById(task._id)
            .populate('assignedTo', 'name email')
            .populate('assignedBy', 'name')
            .populate('comments.userId', 'name');

        return NextResponse.json({ task: updated });
    } catch (error: any) {
        if (error.message === 'Authentication required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        console.error('Task update error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const user = await requireAuth();
        await dbConnect();

        if (user.role !== 'admin') {
            return NextResponse.json({ error: 'Only admins can delete tasks' }, { status: 403 });
        }

        const task = await Task.findByIdAndDelete(params.id);
        if (!task) {
            return NextResponse.json({ error: 'Task not found' }, { status: 404 });
        }

        return NextResponse.json({ message: 'Task deleted successfully' });
    } catch (error: any) {
        if (error.message === 'Authentication required') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        console.error('Task delete error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

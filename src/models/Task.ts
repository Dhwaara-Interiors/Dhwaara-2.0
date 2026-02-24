import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ITaskComment {
    userId: mongoose.Types.ObjectId;
    text: string;
    createdAt: Date;
}

export interface ITask extends Document {
    title: string;
    description: string;
    ticketId: string;
    assignedTo: mongoose.Types.ObjectId;
    assignedBy: mongoose.Types.ObjectId;
    status: 'todo' | 'in-progress' | 'in-review' | 'done';
    priority: 'low' | 'medium' | 'high' | 'critical';
    dueDate?: Date;
    comments: ITaskComment[];
    createdAt: Date;
    updatedAt: Date;
}

const TaskCommentSchema = new Schema<ITaskComment>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        text: {
            type: String,
            required: true,
            trim: true,
        },
        createdAt: {
            type: Date,
            default: Date.now,
        },
    },
    { _id: true }
);

const TaskSchema = new Schema<ITask>(
    {
        title: {
            type: String,
            required: [true, 'Title is required'],
            trim: true,
        },
        description: {
            type: String,
            default: '',
            trim: true,
        },
        ticketId: {
            type: String,
            unique: true,
        },
        assignedTo: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Assignee is required'],
        },
        assignedBy: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Assigner is required'],
        },
        status: {
            type: String,
            enum: ['todo', 'in-progress', 'in-review', 'done'],
            default: 'todo',
        },
        priority: {
            type: String,
            enum: ['low', 'medium', 'high', 'critical'],
            default: 'medium',
        },
        dueDate: {
            type: Date,
        },
        comments: [TaskCommentSchema],
    },
    {
        timestamps: true,
    }
);

// Auto-generate ticketId
TaskSchema.pre('save', async function (next) {
    if (!this.ticketId) {
        const count = await mongoose.models.Task.countDocuments();
        this.ticketId = `TASK-${String(count + 1).padStart(3, '0')}`;
    }
    next();
});

TaskSchema.index({ assignedTo: 1, status: 1 });
TaskSchema.index({ assignedBy: 1 });

const Task: Model<ITask> =
    mongoose.models.Task || mongoose.model<ITask>('Task', TaskSchema);

export default Task;

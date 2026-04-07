import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ILeaveRequest extends Document {
    userId: mongoose.Types.ObjectId;
    startDate: Date;
    endDate: Date;
    leaveType: 'casual' | 'sick' | 'personal' | 'wfh';
    reason: string;
    status: 'pending' | 'approved' | 'rejected';
    reviewedBy?: mongoose.Types.ObjectId;
    reviewNotes?: string;
    createdAt: Date;
    updatedAt: Date;
}

const LeaveRequestSchema = new Schema<ILeaveRequest>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'User ID is required'],
        },
        startDate: {
            type: Date,
            required: [true, 'Start date is required'],
        },
        endDate: {
            type: Date,
            required: [true, 'End date is required'],
        },
        leaveType: {
            type: String,
            enum: ['casual', 'sick', 'personal', 'wfh'],
            default: 'casual',
        },
        reason: {
            type: String,
            required: [true, 'Reason is required'],
            trim: true,
        },
        status: {
            type: String,
            enum: ['pending', 'approved', 'rejected'],
            default: 'pending',
        },
        reviewedBy: {
            type: Schema.Types.ObjectId,
            ref: 'User',
        },
        reviewNotes: {
            type: String,
            trim: true,
        },
    },
    {
        timestamps: true,
    }
);

LeaveRequestSchema.index({ userId: 1, status: 1 });

const LeaveRequest: Model<ILeaveRequest> =
    mongoose.models.LeaveRequest || mongoose.model<ILeaveRequest>('LeaveRequest', LeaveRequestSchema);

export default LeaveRequest;

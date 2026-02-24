import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ILeaveBalance extends Document {
    userId: mongoose.Types.ObjectId;
    year: number;
    totalLeaves: number;
    usedLeaves: number;
    carriedForward: number;
    createdAt: Date;
    updatedAt: Date;
}

const LeaveBalanceSchema = new Schema<ILeaveBalance>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'User ID is required'],
        },
        year: {
            type: Number,
            required: [true, 'Year is required'],
        },
        totalLeaves: {
            type: Number,
            default: 12, // 1 leave per month
        },
        usedLeaves: {
            type: Number,
            default: 0,
        },
        carriedForward: {
            type: Number,
            default: 0,
        },
    },
    {
        timestamps: true,
    }
);

LeaveBalanceSchema.index({ userId: 1, year: 1 }, { unique: true });

const LeaveBalance: Model<ILeaveBalance> =
    mongoose.models.LeaveBalance || mongoose.model<ILeaveBalance>('LeaveBalance', LeaveBalanceSchema);

export default LeaveBalance;

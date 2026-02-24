import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IClockSession {
    clockInTime: Date;
    clockOutTime?: Date;
    clockInLocation?: { lat: number; lng: number };
    clockOutLocation?: { lat: number; lng: number };
    hours: number;
}

export interface IAttendance extends Document {
    userId: mongoose.Types.ObjectId;
    date: Date;
    sessions: IClockSession[];
    totalHours: number;
    status: 'present' | 'absent' | 'half-day' | 'on-leave' | 'working-remotely';
    notes?: string;
    createdAt: Date;
    updatedAt: Date;
}

const ClockSessionSchema = new Schema<IClockSession>(
    {
        clockInTime: { type: Date, required: true },
        clockOutTime: { type: Date },
        clockInLocation: {
            lat: Number,
            lng: Number,
        },
        clockOutLocation: {
            lat: Number,
            lng: Number,
        },
        hours: { type: Number, default: 0 },
    },
    { _id: true }
);

const AttendanceSchema = new Schema<IAttendance>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'User ID is required'],
        },
        date: {
            type: Date,
            required: [true, 'Date is required'],
        },
        sessions: {
            type: [ClockSessionSchema],
            default: [],
        },
        totalHours: {
            type: Number,
            default: 0,
        },
        status: {
            type: String,
            enum: ['present', 'absent', 'half-day', 'on-leave', 'working-remotely'],
            default: 'present',
        },
        notes: {
            type: String,
        },
    },
    {
        timestamps: true,
    }
);

AttendanceSchema.index({ userId: 1, date: 1 });

const Attendance: Model<IAttendance> =
    mongoose.models.Attendance || mongoose.model<IAttendance>('Attendance', AttendanceSchema);

export default Attendance;

import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IHoliday extends Document {
    name: string;
    date: Date;
    type: 'public' | 'company';
    description?: string;
    createdAt: Date;
    updatedAt: Date;
}

const HolidaySchema = new Schema<IHoliday>(
    {
        name: {
            type: String,
            required: [true, 'Holiday name is required'],
            trim: true,
        },
        date: {
            type: Date,
            required: [true, 'Date is required'],
        },
        type: {
            type: String,
            enum: ['public', 'company'],
            default: 'public',
        },
        description: {
            type: String,
        },
    },
    {
        timestamps: true,
    }
);

const Holiday: Model<IHoliday> =
    mongoose.models.Holiday || mongoose.model<IHoliday>('Holiday', HolidaySchema);

export default Holiday;

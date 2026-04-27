import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IJobApplication extends Document {
    name: string;
    email: string;
    phone: string;
    role: 'Interior Designer' | 'Site Engineer';
    experience: string;
    coverLetter: string;
    linkedinUrl?: string;
    portfolioUrl?: string;
    status: 'new' | 'reviewed' | 'shortlisted' | 'rejected';
    appliedAt: Date;
}

const JobApplicationSchema = new Schema<IJobApplication>(
    {
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, trim: true, lowercase: true },
        phone: { type: String, required: true, trim: true },
        role: {
            type: String,
            required: true,
            enum: ['Interior Designer', 'Site Engineer'],
        },
        experience: { type: String, required: true },
        coverLetter: { type: String, required: true },
        linkedinUrl: { type: String, trim: true },
        portfolioUrl: { type: String, trim: true },
        status: {
            type: String,
            enum: ['new', 'reviewed', 'shortlisted', 'rejected'],
            default: 'new',
        },
        appliedAt: { type: Date, default: Date.now },
    },
    { timestamps: true }
);

const JobApplication: Model<IJobApplication> =
    mongoose.models.JobApplication ||
    mongoose.model<IJobApplication>('JobApplication', JobApplicationSchema);

export default JobApplication;

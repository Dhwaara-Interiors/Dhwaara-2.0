import mongoose, { Schema, Document, Model } from 'mongoose';
import bcrypt from 'bcryptjs';

export interface IUser extends Document {
    name: string;
    email: string;
    password: string;
    employeeId: string;
    role: 'employee' | 'admin';
    department: string;
    designation: string;
    phone: string;
    joinDate: Date;
    dateOfBirth: Date;
    isActive: boolean;
    isExited: boolean;
    exitDate?: Date;
    mustChangePassword: boolean;
    // Extended profile fields
    profilePicture: string;
    location: string;
    businessUnit: string;
    about: string;
    jobLove: string;
    hobbies: string;
    createdAt: Date;
    updatedAt: Date;
    comparePassword(candidatePassword: string): Promise<boolean>;
}

const UserSchema = new Schema<IUser>(
    {
        name: {
            type: String,
            required: [true, 'Name is required'],
            trim: true,
        },
        email: {
            type: String,
            required: [true, 'Email is required'],
            unique: true,
            lowercase: true,
            trim: true,
        },
        password: {
            type: String,
            required: [true, 'Password is required'],
            minlength: [6, 'Password must be at least 6 characters'],
            select: false,
        },
        employeeId: {
            type: String,
            required: [true, 'Employee ID is required'],
            unique: true,
            uppercase: true,
            trim: true,
        },
        role: {
            type: String,
            enum: ['employee', 'admin'],
            default: 'employee',
        },
        department: {
            type: String,
            default: '',
        },
        designation: {
            type: String,
            default: '',
        },
        phone: {
            type: String,
            default: '',
        },
        joinDate: {
            type: Date,
            default: Date.now,
        },
        dateOfBirth: {
            type: Date,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
        isExited: {
            type: Boolean,
            default: false,
        },
        exitDate: {
            type: Date,
        },
        mustChangePassword: {
            type: Boolean,
            default: false,
        },
        profilePicture: {
            type: String,
            default: '',
        },
        location: {
            type: String,
            default: '',
        },
        businessUnit: {
            type: String,
            default: 'Dhwaara Interiors',
        },
        about: {
            type: String,
            default: '',
        },
        jobLove: {
            type: String,
            default: '',
        },
        hobbies: {
            type: String,
            default: '',
        },
    },
    {
        timestamps: true,
    }
);

UserSchema.pre('save', async function (next) {
    if (!this.isModified('password')) return next();

    try {
        const salt = await bcrypt.genSalt(12);
        this.password = await bcrypt.hash(this.password, salt);
        next();
    } catch (error: any) {
        next(error);
    }
});

UserSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
    return bcrypt.compare(candidatePassword, this.password);
};

const User: Model<IUser> = mongoose.models.User || mongoose.model<IUser>('User', UserSchema);

export default User;

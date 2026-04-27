import { NextRequest, NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import JobApplication from '@/models/JobApplication';
import { sendApplicantConfirmation, sendHrNotification } from '@/lib/email';

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();

        const { name, email, phone, role, experience, coverLetter, linkedinUrl, portfolioUrl } = body;

        // Basic validation
        if (!name || !email || !phone || !role || !experience || !coverLetter) {
            return NextResponse.json(
                { success: false, message: 'Please fill in all required fields.' },
                { status: 400 }
            );
        }

        if (!['Interior Designer', 'Site Engineer'].includes(role)) {
            return NextResponse.json(
                { success: false, message: 'Invalid role specified.' },
                { status: 400 }
            );
        }

        // Email format check
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return NextResponse.json(
                { success: false, message: 'Please enter a valid email address.' },
                { status: 400 }
            );
        }

        await dbConnect();

        // Save to MongoDB
        const application = await JobApplication.create({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            phone: phone.trim(),
            role,
            experience,
            coverLetter: coverLetter.trim(),
            linkedinUrl: linkedinUrl?.trim() || undefined,
            portfolioUrl: portfolioUrl?.trim() || undefined,
        });

        // Send emails (non-blocking — don't fail the response if email fails)
        const emailPromises = [
            sendApplicantConfirmation({ name, email, role }).catch((err) =>
                console.error('Applicant email failed:', err)
            ),
            sendHrNotification({ name, email, phone, role, experience, coverLetter, linkedinUrl, portfolioUrl }).catch(
                (err) => console.error('HR email failed:', err)
            ),
        ];

        await Promise.allSettled(emailPromises);

        return NextResponse.json(
            {
                success: true,
                message: `Thank you ${name}! Your application for ${role} has been submitted successfully. Check your email for confirmation.`,
                applicationId: application._id,
            },
            { status: 201 }
        );
    } catch (error: any) {
        console.error('Career application error:', error);
        return NextResponse.json(
            { success: false, message: 'Something went wrong. Please try again.' },
            { status: 500 }
        );
    }
}

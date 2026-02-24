import type { Metadata } from 'next';
import { Playfair_Display, Plus_Jakarta_Sans } from 'next/font/google';
import AuthProvider from '@/components/AuthProvider';
import './globals.css';

const playfair = Playfair_Display({
    subsets: ['latin'],
    variable: '--font-playfair',
});

const plusJakarta = Plus_Jakarta_Sans({
    subsets: ['latin'],
    variable: '--font-plus-jakarta',
});

export const metadata: Metadata = {
    title: 'Dhwaara Interiors | Employee Management',
    description: 'Official employee management portal for Dhwaara Designs PVT LTD',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" className={`${playfair.variable} ${plusJakarta.variable}`}>
            <body className="font-sans">
                <AuthProvider>{children}</AuthProvider>
            </body>
        </html>
    );
}

import './globals.css';
import AppChrome from '@/components/AppChrome';

export const metadata = {
  title: 'DiagnosticOS - AI Screening & Diagnostic Platform',
  description: 'Generic, domain-category & audience-driven conversational AI screening platform with real-time validation and executive analytical reports.'
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-[#090d16] text-slate-100 antialiased selection:bg-indigo-500 selection:text-white">
        <AppChrome>{children}</AppChrome>
      </body>
    </html>
  );
}

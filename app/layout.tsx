import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Expense Tracker | Everyday spending, clearly',
  description: 'A personal expense tracker with category insights, search, date filters and CSV export. Your records stay in your browser.',
  applicationName: 'Expense Tracker',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}

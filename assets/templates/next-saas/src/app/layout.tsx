import './globals.css';
import { buildSoftwareJsonLd, getSEOTags } from '@/lib/seo';

export const metadata = getSEOTags();

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const jsonLd = buildSoftwareJsonLd();
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#0b0d10] text-[#f4f4f5]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}

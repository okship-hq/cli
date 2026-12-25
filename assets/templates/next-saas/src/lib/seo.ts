import type { Metadata } from 'next';
import { siteConfig } from '@/config';

export interface SeoTagInput {
  title?: string;
  description?: string;
  canonicalPath?: string;
  noIndex?: boolean;
}

export function getSEOTags(input: SeoTagInput = {}): Metadata {
  const title = input.title ? `${input.title} | ${siteConfig.appName}` : `${siteConfig.appName} — Fast, Verified SaaS`;
  const description = input.description ?? siteConfig.description;
  const canonicalPath = input.canonicalPath ?? '/';
  const canonicalUrl = canonicalPath.startsWith('http')
    ? canonicalPath
    : `${siteConfig.url}${canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`}`;

  return {
    metadataBase: new URL(siteConfig.url),
    title,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: siteConfig.appName,
      type: 'website'
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description
    },
    ...(input.noIndex ? { robots: { index: false, follow: false } } : {})
  };
}

export function buildSoftwareJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: siteConfig.appName,
    description: siteConfig.description,
    url: siteConfig.url,
    applicationCategory: 'WebApplication'
  };
}

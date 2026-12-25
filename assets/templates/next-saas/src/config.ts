export type SiteTheme = 'obsidian' | 'alabaster' | 'terminal';

export interface SitePlan {
  id: string;
  name: string;
  monthlyUsd: number;
  yearlyUsd: number;
  oneTimeUsd?: number;
  description: string;
  featured?: boolean;
}

export const siteConfig = {
  appName: '{{brand}}',
  slug: '{{slug}}',
  domain: '{{domain}}',
  url: 'https://{{domain}}',
  supportEmail: 'support@{{domain}}',
  description: '{{brand}} helps teams ship faster with reliable, AI-discoverable software.',
  theme: 'obsidian' as SiteTheme,
  routes: {
    home: '/',
    login: '/login',
    dashboard: '/dashboard',
    pricing: '/pricing',
    blog: '/blog',
    admin: '/admin'
  },
  plans: [
    {
      id: 'starter',
      name: 'Starter',
      monthlyUsd: 0,
      yearlyUsd: 0,
      description: 'Try the core workflow free with email, magic link, or OAuth sign-in.'
    },
    {
      id: 'pro',
      name: 'Pro',
      monthlyUsd: 19,
      yearlyUsd: 180,
      description: 'Unlimited usage, webhook-synced access, AI credits, and self-serve billing portal.',
      featured: true
    },
    {
      id: 'lifetime',
      name: 'Lifetime Pass',
      monthlyUsd: 0,
      yearlyUsd: 0,
      oneTimeUsd: 149,
      description: 'One-time payment for permanent Pro access and all future updates.'
    }
  ] satisfies SitePlan[]
};

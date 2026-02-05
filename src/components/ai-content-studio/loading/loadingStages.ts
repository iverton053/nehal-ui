export interface LoadingStage {
  id: string;
  label: string;
  icon: string;
  duration: number; // milliseconds
  tip?: string;
}

export type GeneratorType = 'ad-copy' | 'blog-post' | 'script' | 'landing-page' | 'repurposer';

export const loadingStages: Record<GeneratorType, LoadingStage[]> = {
  'ad-copy': [
    {
      id: 'brand-analysis',
      label: 'Analyzing brand guidelines...',
      icon: 'Sparkles',
      duration: 2000,
      tip: 'We check your brand voice, colors, and restrictions',
    },
    {
      id: 'platform-research',
      label: 'Researching platform best practices...',
      icon: 'Search',
      duration: 2500,
      tip: 'Each platform has unique requirements for optimal performance',
    },
    {
      id: 'audience-optimization',
      label: 'Optimizing for target audience...',
      icon: 'Users',
      duration: 2000,
      tip: 'Tailoring language and tone for your specific audience',
    },
    {
      id: 'copy-generation',
      label: 'Generating persuasive copy...',
      icon: 'PenTool',
      duration: 5000,
      tip: 'Creating compelling hooks and calls-to-action',
    },
    {
      id: 'ab-variants',
      label: 'Creating A/B test variants...',
      icon: 'GitBranch',
      duration: 3000,
      tip: 'Multiple variations help identify top performers',
    },
    {
      id: 'quality-check',
      label: 'Running quality checks...',
      icon: 'CheckCircle',
      duration: 2000,
      tip: 'Verifying brand compliance and platform fit',
    },
  ],

  'blog-post': [
    {
      id: 'topic-analysis',
      label: 'Analyzing topic and keywords...',
      icon: 'Search',
      duration: 2500,
      tip: 'Understanding the core message and SEO opportunities',
    },
    {
      id: 'seo-research',
      label: 'Researching SEO opportunities...',
      icon: 'TrendingUp',
      duration: 3000,
      tip: 'Identifying keyword density and semantic variations',
    },
    {
      id: 'content-structure',
      label: 'Structuring content outline...',
      icon: 'List',
      duration: 2000,
      tip: 'Creating a logical flow with engaging headers',
    },
    {
      id: 'content-generation',
      label: 'Generating comprehensive content...',
      icon: 'FileText',
      duration: 8000,
      tip: 'Writing detailed, engaging paragraphs',
    },
    {
      id: 'readability-optimization',
      label: 'Optimizing for readability...',
      icon: 'Eye',
      duration: 2000,
      tip: 'Ensuring clear, scannable content structure',
    },
    {
      id: 'seo-finalization',
      label: 'Finalizing SEO elements...',
      icon: 'CheckCircle',
      duration: 2000,
      tip: 'Meta descriptions, title tags, and internal links',
    },
  ],

  'script': [
    {
      id: 'platform-analysis',
      label: 'Understanding platform requirements...',
      icon: 'Monitor',
      duration: 2000,
      tip: 'Each platform has optimal timing and format',
    },
    {
      id: 'audience-analysis',
      label: 'Analyzing target audience...',
      icon: 'Users',
      duration: 2000,
      tip: 'Tailoring tone and style for engagement',
    },
    {
      id: 'narrative-structure',
      label: 'Crafting narrative structure...',
      icon: 'Layout',
      duration: 3000,
      tip: 'Building a compelling story arc',
    },
    {
      id: 'script-generation',
      label: 'Generating engaging script...',
      icon: 'Video',
      duration: 5000,
      tip: 'Creating attention-grabbing content',
    },
    {
      id: 'hooks-ctas',
      label: 'Adding hooks and CTAs...',
      icon: 'Zap',
      duration: 2000,
      tip: 'Optimizing for retention and action',
    },
    {
      id: 'timing-review',
      label: 'Reviewing timing and pacing...',
      icon: 'Clock',
      duration: 2000,
      tip: 'Ensuring optimal video length',
    },
  ],

  'landing-page': [
    {
      id: 'goal-analysis',
      label: 'Analyzing conversion goals...',
      icon: 'Target',
      duration: 2000,
      tip: 'Understanding what action you want visitors to take',
    },
    {
      id: 'cro-research',
      label: 'Researching high-converting patterns...',
      icon: 'TrendingUp',
      duration: 3000,
      tip: 'Applying proven conversion optimization principles',
    },
    {
      id: 'section-structure',
      label: 'Structuring page sections...',
      icon: 'Layout',
      duration: 2000,
      tip: 'Hero, benefits, features, social proof, CTA',
    },
    {
      id: 'copy-generation',
      label: 'Generating persuasive copy...',
      icon: 'PenTool',
      duration: 5000,
      tip: 'Creating compelling headlines and body text',
    },
    {
      id: 'cro-optimization',
      label: 'Optimizing for conversions...',
      icon: 'Sparkles',
      duration: 2000,
      tip: 'Adding urgency, scarcity, and trust elements',
    },
    {
      id: 'trust-elements',
      label: 'Adding trust elements...',
      icon: 'Shield',
      duration: 2000,
      tip: 'Social proof and credibility markers',
    },
  ],

  'repurposer': [
    {
      id: 'content-fetch',
      label: 'Fetching source content...',
      icon: 'Download',
      duration: 2000,
      tip: 'Extracting content from the original source',
    },
    {
      id: 'content-analysis',
      label: 'Analyzing content structure...',
      icon: 'Search',
      duration: 2500,
      tip: 'Identifying key messages and themes',
    },
    {
      id: 'message-extraction',
      label: 'Identifying key messages...',
      icon: 'MessageSquare',
      duration: 2000,
      tip: 'Finding the core ideas to repurpose',
    },
    {
      id: 'platform-adaptation',
      label: 'Adapting for each platform...',
      icon: 'Layers',
      duration: 6000,
      tip: 'Creating platform-specific variations',
    },
    {
      id: 'format-optimization',
      label: 'Optimizing formats...',
      icon: 'Wand2',
      duration: 2000,
      tip: 'Adjusting length, hashtags, and style',
    },
    {
      id: 'finalization',
      label: 'Finalizing variations...',
      icon: 'CheckCircle',
      duration: 2000,
      tip: 'Quality checking all outputs',
    },
  ],
};

// Helper to get total duration for a generator type
export function getTotalDuration(type: GeneratorType): number {
  return loadingStages[type].reduce((sum, stage) => sum + stage.duration, 0);
}

// Tips that rotate during loading
export const generalTips = [
  'AI-generated content performs best when combined with human review.',
  'Tip: A/B test your content to find what resonates with your audience.',
  'Did you know? Consistent brand voice increases trust by 33%.',
  'Pro tip: Use generated content as a starting point, then personalize.',
  'Fact: Platform-optimized content gets 2x more engagement.',
  'Best practice: Always review AI content for brand accuracy.',
];

export function getRandomTip(): string {
  return generalTips[Math.floor(Math.random() * generalTips.length)];
}

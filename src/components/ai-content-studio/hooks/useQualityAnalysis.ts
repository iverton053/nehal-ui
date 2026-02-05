import { useMemo } from 'react';

interface QualityScores {
  brandCompliance: number;
  platformFit: number;
  readability: number;
  engagementPrediction: number;
}

interface QualityAnalysisParams {
  content: string;
  platform?: string;
  doNotUsePhrases?: string[];
  targetKeywords?: string[];
  maxLength?: number;
}

/**
 * Calculate Flesch-Kincaid readability score (simplified)
 * Returns 0-100 where higher is more readable
 */
function calculateReadability(text: string): number {
  if (!text || text.length < 10) return 85;

  // Count sentences (rough approximation)
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0).length || 1;

  // Count words
  const words = text.split(/\s+/).filter(w => w.length > 0).length || 1;

  // Count syllables (rough approximation: vowel groups)
  const syllables = (text.match(/[aeiouy]+/gi) || []).length || 1;

  // Flesch Reading Ease formula
  const wordsPerSentence = words / sentences;
  const syllablesPerWord = syllables / words;

  // Flesch Reading Ease = 206.835 - 1.015 * (words/sentences) - 84.6 * (syllables/words)
  const fleschScore = 206.835 - (1.015 * wordsPerSentence) - (84.6 * syllablesPerWord);

  // Normalize to 0-100 and ensure reasonable bounds
  return Math.min(100, Math.max(30, Math.round(fleschScore)));
}

/**
 * Check brand compliance by looking for restricted phrases
 */
function calculateBrandCompliance(content: string, doNotUsePhrases: string[]): number {
  if (!content || doNotUsePhrases.length === 0) return 98;

  const lowerContent = content.toLowerCase();
  let violations = 0;

  for (const phrase of doNotUsePhrases) {
    if (lowerContent.includes(phrase.toLowerCase())) {
      violations++;
    }
  }

  if (violations === 0) return 100;
  if (violations === 1) return 85;
  if (violations === 2) return 70;
  return Math.max(50, 100 - (violations * 15));
}

/**
 * Calculate platform fit based on content characteristics
 */
function calculatePlatformFit(content: string, platform?: string): number {
  if (!content || !platform) return 88;

  const length = content.length;

  const platformLimits: Record<string, { optimal: number; max: number }> = {
    google: { optimal: 90, max: 150 },
    facebook: { optimal: 200, max: 500 },
    instagram: { optimal: 150, max: 300 },
    linkedin: { optimal: 200, max: 600 },
    twitter: { optimal: 100, max: 280 },
    youtube: { optimal: 300, max: 5000 },
    tiktok: { optimal: 100, max: 300 },
  };

  const limits = platformLimits[platform.toLowerCase()] || { optimal: 200, max: 500 };

  if (length <= limits.optimal) return 100;
  if (length <= limits.max) return 90;
  if (length <= limits.max * 1.2) return 75;
  return 60;
}

/**
 * Predict engagement based on content characteristics
 */
function calculateEngagementPrediction(
  content: string,
  targetKeywords?: string[]
): number {
  if (!content) return 70;

  let score = 75; // Base score

  const lowerContent = content.toLowerCase();

  // Check for engagement elements
  const hasQuestion = /\?/.test(content);
  const hasExclamation = /!/.test(content);
  const hasNumbers = /\d+/.test(content);
  const hasCTA = /(click|sign up|learn more|get started|try|discover|join|buy|shop|subscribe)/i.test(content);
  const hasEmotionalWords = /(amazing|incredible|exclusive|limited|free|new|proven|guaranteed|save|easy|fast)/i.test(content);
  const hasPersonalization = /(you|your|you're|yourself)/i.test(content);

  if (hasQuestion) score += 5;
  if (hasExclamation) score += 3;
  if (hasNumbers) score += 4;
  if (hasCTA) score += 8;
  if (hasEmotionalWords) score += 5;
  if (hasPersonalization) score += 5;

  // Check for target keywords
  if (targetKeywords && targetKeywords.length > 0) {
    const keywordMatches = targetKeywords.filter(kw =>
      lowerContent.includes(kw.toLowerCase())
    ).length;
    score += Math.min(10, keywordMatches * 3);
  }

  // Check content structure
  const hasMultipleSentences = (content.match(/[.!?]/g) || []).length >= 2;
  if (hasMultipleSentences) score += 3;

  // Normalize
  return Math.min(98, Math.max(55, score));
}

/**
 * Hook to calculate quality scores for generated content
 */
export function useQualityAnalysis(params: QualityAnalysisParams): QualityScores {
  const {
    content,
    platform,
    doNotUsePhrases = [],
    targetKeywords = [],
    maxLength: _maxLength, // eslint-disable-line
  } = params;

  const scores = useMemo(() => {
    return {
      brandCompliance: calculateBrandCompliance(content, doNotUsePhrases),
      platformFit: calculatePlatformFit(content, platform),
      readability: calculateReadability(content),
      engagementPrediction: calculateEngagementPrediction(content, targetKeywords),
    };
  }, [content, platform, doNotUsePhrases, targetKeywords]);

  return scores;
}

/**
 * Static function version for non-hook usage
 */
export function analyzeContentQuality(params: QualityAnalysisParams): QualityScores {
  const {
    content,
    platform,
    doNotUsePhrases = [],
    targetKeywords = [],
  } = params;

  return {
    brandCompliance: calculateBrandCompliance(content, doNotUsePhrases),
    platformFit: calculatePlatformFit(content, platform),
    readability: calculateReadability(content),
    engagementPrediction: calculateEngagementPrediction(content, targetKeywords),
  };
}

export default useQualityAnalysis;

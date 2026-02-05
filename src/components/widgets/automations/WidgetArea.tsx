// Minimal widget registry - only keeping widgets still in use
export interface WidgetInfo {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: string;
  color: string;
}

// Only the 2 widgets still used by AnalyticsDashboard
export const WIDGET_REGISTRY: WidgetInfo[] = [
  {
    id: 'tech-stack-analyzer',
    title: 'Tech Stack Analyzer',
    description: 'Analyze technology stacks and infrastructure',
    icon: 'Layers',
    category: 'analytics',
    color: 'bg-blue-600'
  },
  {
    id: 'ai-recommendations',
    title: 'AI Recommendations',
    description: 'Get AI-powered insights and suggestions',
    icon: 'Brain',
    category: 'ai',
    color: 'bg-purple-600'
  }
];

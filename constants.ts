import { EmailStyle, EmailLength, ResponseFormat } from './types';

export const LANGUAGES = [
  'English (US)',
  'English (UK)',
  'Spanish',
  'French',
  'German',
  'Italian',
  'Portuguese',
  'Chinese (Simplified)',
  'Japanese',
  'Korean',
  'Vietnamese'
];

export const LENGTH_OPTIONS: EmailLength[] = ['Short', 'Medium', 'Long'];

export const RESPONSE_FORMATS: { id: ResponseFormat; label: string; icon: string }[] = [
  { id: 'Email', label: 'Email', icon: 'Mail' },
  { id: 'Chat', label: 'Chat', icon: 'MessageSquare' },
  { id: 'Markdown', label: 'Markdown', icon: 'FileText' },
];

export const STYLE_OPTIONS: EmailStyle[] = [
  'Auto Detect',
  'Professional',
  'Friendly',
  'Concise',
  'Persuasive',
  'Inspirational',
  'Empathetic',
  'Polite',
  'Direct',
  'Formal'
];

export const STYLE_EMOJIS: Record<EmailStyle, string> = {
  'Auto Detect': '🤖',
  'Professional': '👔',
  'Friendly': '👋',
  'Concise': '⚡',
  'Persuasive': '🎯',
  'Inspirational': '✨',
  'Empathetic': '❤️',
  'Polite': '🎩',
  'Direct': '🏹',
  'Formal': '📜'
};

export const DEFAULT_PROMPT = "I need to ask for a refund for a defective laptop I bought last week. Order #12345.";
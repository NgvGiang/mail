
export type EmailLength = 'Short' | 'Medium' | 'Long';

export type ResponseFormat = 'Email' | 'Chat' | 'Markdown';

export type EmailStyle = 
  | 'Auto Detect'
  | 'Professional' 
  | 'Friendly' 
  | 'Concise' 
  | 'Persuasive' 
  | 'Inspirational' 
  | 'Empathetic' 
  | 'Polite' 
  | 'Direct'
  | 'Formal';

export interface EmailOptions {
  language: string;
  length: EmailLength;
  styles: EmailStyle[];
  useEmoji: boolean;
  format: ResponseFormat;
}

export interface GeneratedResponse {
  subject: string;
  body: string;
}

export interface Template {
  id: string;
  name: string;
  subject: string;
  body: string;
  format: ResponseFormat;
  createdAt: number;
}

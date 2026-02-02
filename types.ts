export enum ProviderType {
  GMAIL = 'GMAIL',
  YAHOO = 'YAHOO',
  SMTP = 'SMTP',
  AWS = 'AWS',
}

export enum CampaignStatus {
  DRAFT = 'DRAFT',
  ACTIVE = 'ACTIVE',
  PAUSED = 'PAUSED',
  COMPLETED = 'COMPLETED',
  WARMUP = 'WARMUP',
}

export interface EmailAccount {
  id: string;
  email: string;
  provider: ProviderType;
  dailyLimit: number;
  sentToday: number;
  healthScore: number; // 0-100
  status: 'connected' | 'disconnected' | 'error';
  config?: any; // To store SMTP/AWS details mock
  senderName?: string;
  lastSentAt?: string;
}

export interface EmailVariant {
  id: string;
  subject: string;
  body: string; // HTML allowed
  weight: number; // 0-100 probability
}

export interface Contact {
  id: string;
  email: string;
  firstName: string;
  lastName?: string;
  company?: string;
  status: 'valid' | 'invalid' | 'risky' | 'unknown';
  addedAt: string;
}

export interface Campaign {
  id: string;
  name: string;
  status: CampaignStatus;
  createdAt: string;
  lastUpdated?: string; // For simulation calculation
  accountId?: string; // Linked Email Account
  stats: {
    sent: number;
    opened: number;
    replied: number;
    bounced: number;
  };
  schedule: {
    startDate: string;
    duration: number; // In days
    startTime: string; // "09:00"
    endTime: string; // "17:00"
    timezone: string;
    days: string[]; // ["Mon", "Tue"...]
    minDelay: number; // seconds
    maxDelay: number; // seconds
    dailyLimit: number;
    rampUp: boolean;
  };
  variants: EmailVariant[];
  contactsCount: number;
  audienceIds?: string[]; // IDs of contacts in this campaign
  sentContactIds: string[]; // IDs of contacts who have already received the email
}

export interface SpamCheckResult {
  score: number; // 0-10 (0 is best)
  warnings: string[];
}

export interface ErrorReport {
  id: string;
  timestamp: string;
  campaignName: string;
  recipient: string;
  errorType: 'BOUNCE' | 'SPAM_BLOCK' | 'TIMEOUT' | 'AUTH_ERROR';
  message: string;
}

export interface GlobalSettings {
  orgName: string;
  globalDailyLimit: number;
  blacklistDomains: string;
  geminiApiKey?: string;
}

export interface InboxMessage {
  id: string;
  from: string;
  email: string;
  subject: string;
  preview: string;
  fullBody: string;
  time: string;
  read: boolean;
  campaignId?: string;
}
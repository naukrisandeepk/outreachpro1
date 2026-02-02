import { Campaign, CampaignStatus, EmailAccount, ProviderType, Contact, ErrorReport, GlobalSettings, InboxMessage } from '../types';

// Storage Keys
const CAMPAIGNS_KEY = 'outreach_pro_campaigns';
const ACCOUNTS_KEY = 'outreach_pro_accounts';
const REPORTS_KEY = 'outreach_pro_reports';
const CONTACTS_KEY = 'outreach_pro_contacts';
const SETTINGS_KEY = 'outreach_pro_settings';
const INBOX_KEY = 'outreach_pro_inbox';

// Initial Mock Data (Empty as per requirement)
const INITIAL_ACCOUNTS: EmailAccount[] = [];

// --- CORE PROCESSING LOGIC ---

// This function checks active campaigns and sends emails if conditions are met
export const processActiveCampaigns = async (): Promise<void> => {
    console.log("Processing campaign queue...");
    const [campaigns, accounts, contacts, settings] = await Promise.all([
        getCampaigns(false), // Pass false to avoid recursion
        getAccounts(),
        getAudience(),
        getGlobalSettings()
    ]);

    const now = new Date();
    let accountsUpdated = false;
    let campaignsUpdated = false;

    // Map contacts for easy lookup
    const contactMap = new Map(contacts.map(c => [c.id, c]));

    for (const campaign of campaigns) {
        if (campaign.status !== CampaignStatus.ACTIVE) continue;

        // 1. Check Schedule (Date)
        const startDate = new Date(campaign.schedule.startDate);
        const endDate = new Date(startDate);
        endDate.setDate(startDate.getDate() + (campaign.schedule.duration || 30));
        
        if (now < startDate) continue; // Not started yet
        if (now > endDate) {
            campaign.status = CampaignStatus.COMPLETED;
            campaignsUpdated = true;
            continue;
        }

        // 2. Check Schedule (Time of Day & Days of Week)
        // Note: For simplicity in this demo, we skip complex timezone conversion and assume local time or stored timezone match.
        // A real app would use date-fns-tz
        
        // 3. Check Account Limits
        const account = accounts.find(a => a.id === campaign.accountId);
        if (!account || account.status !== 'connected') {
            console.warn(`Campaign ${campaign.name} has no connected account.`);
            continue;
        }

        // Check Account Daily Limit
        if (account.sentToday >= account.dailyLimit) {
            console.log(`Account ${account.email} reached daily limit.`);
            continue;
        }

        // Check Campaign Daily Limit
        // Calculate how many sent *today* for this campaign. 
        // Since we don't have a per-day log in this simple model, we rely on the throttler interval.
        // But properly, we should track 'sentToday' on the campaign. 
        // For now, we'll rely on the global pacing (minDelay) to control speed.

        // 4. Check Pacing (Min Delay between emails)
        const lastSent = campaign.lastUpdated ? new Date(campaign.lastUpdated).getTime() : 0;
        const delayMs = (campaign.schedule.minDelay || 60) * 1000;
        
        if (now.getTime() - lastSent < delayMs) {
            // Too soon
            continue;
        }

        // 5. Find Next Recipient
        const sentSet = new Set(campaign.sentContactIds || []);
        const nextContactId = campaign.audienceIds?.find(id => !sentSet.has(id));

        if (!nextContactId) {
            if (campaign.contactsCount > 0 && sentSet.size === campaign.contactsCount) {
                campaign.status = CampaignStatus.COMPLETED;
                campaignsUpdated = true;
            }
            continue;
        }

        const contact = contactMap.get(nextContactId);
        if (!contact || !contact.email) {
            // Skip invalid contact
            if (!campaign.sentContactIds) campaign.sentContactIds = [];
            campaign.sentContactIds.push(nextContactId); 
            campaignsUpdated = true;
            continue;
        }

        // 6. Select Content Variant
        const variant = campaign.variants[0]; // Simple selection for now
        if (!variant) continue;

        // 7. Personalize
        let subject = variant.subject;
        let body = variant.body;
        
        subject = subject.replace(/{{firstName}}/g, contact.firstName || '')
                         .replace(/{{lastName}}/g, contact.lastName || '')
                         .replace(/{{company}}/g, contact.company || '');
        
        body = body.replace(/{{firstName}}/g, contact.firstName || '')
                   .replace(/{{lastName}}/g, contact.lastName || '')
                   .replace(/{{company}}/g, contact.company || '')
                   .replace(/{{unsubscribe_url}}/g, '#'); // Dummy unsubscribe

        // 8. SEND REAL EMAIL
        console.log(`Sending email to ${contact.email} via ${account.email}...`);
        
        try {
            const result = await sendEmailInternal(account, contact.email, subject, body);
            
            if (result.success) {
                // Update Campaign Stats
                campaign.stats.sent++;
                if (!campaign.sentContactIds) campaign.sentContactIds = [];
                campaign.sentContactIds.push(contact.id);
                campaign.lastUpdated = now.toISOString();
                
                // Update Account Stats
                account.sentToday++;
                account.lastSentAt = now.toISOString();

                campaignsUpdated = true;
                accountsUpdated = true;
            } else {
                // Log Error
                console.error(`Failed to send to ${contact.email}: ${result.message}`);
                generateReport(campaign.name, contact.email, 'AUTH_ERROR', result.message || 'Unknown SMTP error');
            }
        } catch (e: any) {
            console.error(`Exception sending to ${contact.email}`, e);
            generateReport(campaign.name, contact.email, 'TIMEOUT', e.message);
        }
    }

    if (campaignsUpdated) {
        localStorage.setItem(CAMPAIGNS_KEY, JSON.stringify(campaigns));
    }
    if (accountsUpdated) {
        localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    }
};

const sendEmailInternal = async (account: EmailAccount, to: string, subject: string, body: string) => {
    try {
        const response = await fetch('/api/send-mail', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                ...account.config,
                provider: account.provider,
                to,
                subject,
                html: body.replace(/\n/g, '<br>')
            })
        });
        return await response.json();
    } catch (error) {
        return { success: false, message: "Network error calling send-mail API" };
    }
}

const generateReport = (campaignName: string, recipient: string, type: string, message: string) => {
    const stored = localStorage.getItem(REPORTS_KEY);
    const reports: ErrorReport[] = stored ? JSON.parse(stored) : [];
    reports.unshift({
        id: `err-${Date.now()}`,
        timestamp: new Date().toISOString(),
        campaignName,
        recipient,
        errorType: type as any,
        message
    });
    localStorage.setItem(REPORTS_KEY, JSON.stringify(reports));
}

// --- DATA ACCESS ---

export const getInboxMessages = async (): Promise<InboxMessage[]> => {
    const stored = localStorage.getItem(INBOX_KEY);
    return stored ? JSON.parse(stored) : [];
}

export const markMessageRead = async (id: string): Promise<void> => {
     const messages = await getInboxMessages();
     const updated = messages.map(m => m.id === id ? {...m, read: true} : m);
     localStorage.setItem(INBOX_KEY, JSON.stringify(updated));
}

export const getAccounts = async (): Promise<EmailAccount[]> => {
    const stored = localStorage.getItem(ACCOUNTS_KEY);
    if (!stored) {
        return INITIAL_ACCOUNTS;
    }
    return JSON.parse(stored);
};

export const saveAccount = async (account: EmailAccount): Promise<void> => {
    const accounts = await getAccounts();
    const index = accounts.findIndex(a => a.id === account.id || a.email === account.email);
    if (index >= 0) {
        accounts[index] = account;
    } else {
        accounts.push(account);
    }
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

export const getCampaigns = async (runSimulation = false): Promise<Campaign[]> => {
    const stored = localStorage.getItem(CAMPAIGNS_KEY);
    let campaigns: Campaign[] = stored ? JSON.parse(stored) : [];
    
    // Note: We removed the old simulation logic. The processing is now done by processActiveCampaigns
    // which should be called by the main App interval.
    
    return campaigns; 
};

export const getCampaignById = async (id: string): Promise<Campaign | undefined> => {
    const campaigns = await getCampaigns();
    return campaigns.find(c => c.id === id);
}

export const saveCampaign = async (campaign: Campaign): Promise<void> => {
    const campaigns = await getCampaigns();
    const index = campaigns.findIndex(c => c.id === campaign.id);
    
    // Ensure sentContactIds exists
    if (!campaign.sentContactIds) campaign.sentContactIds = [];

    if (index >= 0) {
        campaigns[index] = campaign;
    } else {
        campaigns.push(campaign);
    }
    
    localStorage.setItem(CAMPAIGNS_KEY, JSON.stringify(campaigns));
    return new Promise((resolve) => setTimeout(resolve, 500));
};

export const deleteCampaign = async (id: string): Promise<void> => {
    const campaigns = await getCampaigns();
    const filtered = campaigns.filter(c => c.id !== id);
    localStorage.setItem(CAMPAIGNS_KEY, JSON.stringify(filtered));
};

export const updateCampaignStatus = async (id: string, status: CampaignStatus): Promise<void> => {
    const campaigns = await getCampaigns();
    const campaign = campaigns.find(c => c.id === id);
    if (campaign) {
        campaign.status = status;
        await saveCampaign(campaign);
    }
}

export const validateContacts = async (file: File): Promise<Contact[]> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const text = e.target?.result as string;
            if (!text) {
                resolve([]);
                return;
            }
            
            const lines = text.split('\n');
            const contacts: Contact[] = [];
            
            // Attempt to determine columns from header
            const headerLine = lines[0] || "";
            const headers = headerLine.toLowerCase().split(',').map(h => h.trim());
            
            const emailIdx = headers.findIndex(h => h.includes('email'));
            const nameIdx = headers.findIndex(h => h.includes('name') || h.includes('first'));
            const companyIdx = headers.findIndex(h => h.includes('company'));
            
            const startRow = (emailIdx !== -1 || nameIdx !== -1) ? 1 : 0;
            
            for(let i = startRow; i < lines.length; i++) {
                const line = lines[i].trim();
                if(!line) continue;
                
                const cols = line.split(',').map(c => c.trim());
                const eIdx = emailIdx !== -1 ? emailIdx : 1;
                const nIdx = nameIdx !== -1 ? nameIdx : 0;
                const cIdx = companyIdx !== -1 ? companyIdx : 2;

                if (cols[eIdx] && cols[eIdx].includes('@')) {
                    contacts.push({
                        id: `cont-${Date.now()}-${i}`,
                        email: cols[eIdx],
                        firstName: cols[nIdx] || 'Friend',
                        company: cols[cIdx] || '',
                        status: 'valid',
                        addedAt: new Date().toISOString()
                    });
                }
            }
            resolve(contacts);
        };
        reader.onerror = () => resolve([]);
        reader.readAsText(file);
    });
}

export const getAudience = async (): Promise<Contact[]> => {
    const stored = localStorage.getItem(CONTACTS_KEY);
    return stored ? JSON.parse(stored) : [];
}

export const saveAudience = async (contacts: Contact[]): Promise<void> => {
    localStorage.setItem(CONTACTS_KEY, JSON.stringify(contacts));
}

export const deleteContacts = async (ids: string[]): Promise<Contact[]> => {
    const current = await getAudience();
    const filtered = current.filter(c => !ids.includes(c.id));
    localStorage.setItem(CONTACTS_KEY, JSON.stringify(filtered));
    return filtered;
}

export const getReports = async (): Promise<ErrorReport[]> => {
    const stored = localStorage.getItem(REPORTS_KEY);
    return stored ? JSON.parse(stored) : [];
}

export const getGlobalSettings = async (): Promise<GlobalSettings> => {
    const stored = localStorage.getItem(SETTINGS_KEY);
    if (stored) return JSON.parse(stored);
    return {
        orgName: 'Acme Corp',
        globalDailyLimit: 500,
        blacklistDomains: 'competitor.com, example.org',
        geminiApiKey: ''
    };
};

export const saveGlobalSettings = async (settings: GlobalSettings): Promise<void> => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
};

// --- REAL API INTEGRATION ---

export const testSmtpConnection = async (config: any): Promise<{success: boolean, message?: string}> => {
    try {
        const response = await fetch('/api/test-connection', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(config)
        });
        return await response.json();
    } catch (error) {
        console.error("API Error", error);
        return { success: false, message: "Could not reach the validation server." };
    }
}

export const sendTestEmail = async (config: any, to: string): Promise<{success: boolean, message?: string}> => {
    try {
        const response = await fetch('/api/send-mail', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...config, to, subject: 'Test Email from OutreachPro', html: '<p>This is a test email to verify your SMTP configuration.</p>' })
        });
        return await response.json();
    } catch (error) {
        console.error("API Error", error);
        return { success: false, message: "Could not send email." };
    }
}

export const testIncomingConnection = async (config: any): Promise<{success: boolean, message?: string}> => {
     return new Promise(resolve => setTimeout(() => {
        resolve({success: true, message: `${config.incomingProtocol} Login Successful (Simulated)`});
    }, 2000));
}

export const getSystemHealth = async () => {
    const accounts = await getAccounts();
    const campaigns = await getCampaigns();
    
    // 1. DNS / Connection Status
    const connectedAccounts = accounts.filter(a => a.status === 'connected');
    const dnsStatus = connectedAccounts.length > 0 ? 'Optimal' : 'Not Configured';
    const dnsDesc = connectedAccounts.length > 0 
        ? `Connected to ${connectedAccounts.length} sender account(s).` 
        : 'No active email accounts found.';

    // 2. Warm-up Status
    const warmupActive = campaigns.some(c => c.status === CampaignStatus.ACTIVE && c.schedule.rampUp);
    const warmupStatus = warmupActive ? 'Active' : 'Inactive';
    const warmupDesc = warmupActive 
        ? 'Ramp-up mode active for running campaigns.' 
        : 'No campaigns currently in warm-up mode.';

    // 3. Bounce Rate
    let totalSent = 0;
    let totalBounced = 0;
    campaigns.forEach(c => {
        totalSent += c.stats.sent;
        totalBounced += c.stats.bounced;
    });
    const bounceRate = totalSent > 0 ? ((totalBounced / totalSent) * 100).toFixed(1) : '0.0';
    const bounceDesc = parseFloat(bounceRate) < 5 
        ? 'Well below the 5% danger threshold.' 
        : 'Critical: Bounce rate exceeding safety limits.';

    // 4. Reputation
    const reputationScore = Math.max(0, 100 - (parseFloat(bounceRate) * 10));

    return {
        dns: { status: dnsStatus, desc: dnsDesc, passing: connectedAccounts.length > 0 },
        warmup: { status: warmupStatus, desc: warmupDesc, passing: warmupActive },
        bounce: { status: `${bounceRate}%`, desc: bounceDesc, passing: parseFloat(bounceRate) < 5 },
        reputation: Math.round(reputationScore)
    };
}
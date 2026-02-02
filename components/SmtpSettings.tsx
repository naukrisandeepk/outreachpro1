import React, { useState, useEffect } from 'react';
import { Save, Server, Shield, Mail, Activity, CheckCircle, AlertCircle, Loader2, Info, ArrowDownCircle, RefreshCw, Send } from 'lucide-react';
import { testSmtpConnection, testIncomingConnection, saveAccount, getAccounts, sendTestEmail } from '../services/mockService';
import { ProviderType, EmailAccount } from '../types';

const SmtpSettings: React.FC = () => {
    const [activeTab, setActiveTab] = useState<ProviderType>(ProviderType.GMAIL);
    const [senderName, setSenderName] = useState("Marketing Team");
    const [bounceEmail, setBounceEmail] = useState("bounces@mycompany.com");
    const [enableIncoming, setEnableIncoming] = useState(false);
    
    // Connection States
    const [isTestingOutbound, setIsTestingOutbound] = useState(false);
    const [isTestingIncoming, setIsTestingIncoming] = useState(false);
    
    const [outboundResult, setOutboundResult] = useState<{success: boolean, message?: string} | null>(null);
    const [incomingResult, setIncomingResult] = useState<{success: boolean, message?: string} | null>(null);
    
    // Test Email State
    const [showTestEmail, setShowTestEmail] = useState(false);
    const [testRecipient, setTestRecipient] = useState("");
    const [sendingTest, setSendingTest] = useState(false);
    
    const [saveStatus, setSaveStatus] = useState<'saved' | null>(null);
    const [currentAccountId, setCurrentAccountId] = useState<string | null>(null);

    const [form, setForm] = useState({
        host: 'smtp.gmail.com', port: '587', user: '', pass: '',
        awsKey: '', awsSecret: '', awsRegion: 'us-east-1', awsFromEmail: '',
        incomingProtocol: 'IMAP',
        incomingHost: 'imap.gmail.com',
        incomingPort: '993'
    });

    // Load settings when tab changes
    useEffect(() => {
        loadSettingsForTab(activeTab);
    }, [activeTab]);

    const loadSettingsForTab = async (provider: ProviderType) => {
        const accounts = await getAccounts();
        const existingAccount = accounts.find(a => a.provider === provider);

        if (existingAccount) {
            setCurrentAccountId(existingAccount.id);
            setSenderName(existingAccount.senderName || "Marketing Team");
            setForm(prev => ({ ...prev, ...existingAccount.config }));
            if (existingAccount.config && typeof existingAccount.config.enableIncoming !== 'undefined') {
                setEnableIncoming(existingAccount.config.enableIncoming);
            }
        } else {
            setCurrentAccountId(null);
            setSenderName("Marketing Team");
            setOutboundResult(null);
            setIncomingResult(null);
            
            let newForm = { 
                host: 'smtp.gmail.com', port: '587', user: '', pass: '',
                awsKey: '', awsSecret: '', awsRegion: 'us-east-1', awsFromEmail: '',
                incomingProtocol: 'IMAP',
                incomingHost: 'imap.gmail.com',
                incomingPort: '993'
            };
            
            if (provider === ProviderType.GMAIL) {
                newForm.host = 'smtp.gmail.com';
            } else if (provider === ProviderType.YAHOO) {
                newForm.host = 'smtp.mail.yahoo.com';
                newForm.incomingHost = 'imap.mail.yahoo.com';
            } else if (provider === ProviderType.SMTP) {
                newForm.host = '';
                setEnableIncoming(false);
            }
            setForm(newForm);
        }
    };

    const handleTabChange = (tab: ProviderType) => {
        setActiveTab(tab);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setForm({...form, [e.target.name]: e.target.value});
        setOutboundResult(null);
        setIncomingResult(null);
    };

    const handleTestOutbound = async () => {
        setIsTestingOutbound(true);
        setOutboundResult(null);
        const result = await testSmtpConnection({ ...form, enableIncoming, provider: activeTab });
        setOutboundResult(result);
        setIsTestingOutbound(false);
    };

    const handleTestIncoming = async () => {
        setIsTestingIncoming(true);
        setIncomingResult(null);
        const result = await testIncomingConnection({ ...form, provider: activeTab });
        setIncomingResult(result);
        setIsTestingIncoming(false);
    };
    
    const handleSendTestEmail = async () => {
        if (!testRecipient) return;
        setSendingTest(true);
        const result = await sendTestEmail({ ...form, provider: activeTab }, testRecipient);
        alert(result.success ? "Test email sent successfully!" : "Failed to send: " + result.message);
        setSendingTest(false);
        setShowTestEmail(false);
    };

    const handleSave = () => {
        const email = activeTab === ProviderType.AWS ? form.awsFromEmail : form.user;
        
        saveAccount({
            id: currentAccountId || `acc-${Date.now()}`,
            email: email || 'connected@account.com',
            provider: activeTab,
            dailyLimit: activeTab === ProviderType.AWS ? 10000 : 200, 
            sentToday: 0,
            healthScore: 100,
            status: 'connected',
            senderName,
            config: { ...form, enableIncoming }
        });
        setSaveStatus('saved');
        setTimeout(() => setSaveStatus(null), 3000);
    };

    const isTestDisabled = () => {
        if (isTestingOutbound) return true;
        if (activeTab === ProviderType.AWS) {
            return !form.awsKey || !form.awsSecret || !form.awsFromEmail;
        }
        return !form.user;
    };

    const AWS_REGIONS = [
        "us-east-1 (N. Virginia)", "us-east-2 (Ohio)", "us-west-1 (N. California)", "us-west-2 (Oregon)",
        "eu-west-1 (Ireland)", "eu-central-1 (Frankfurt)"
    ];

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-6 border-b border-slate-200">
                    <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                        <Server size={24} className="text-indigo-600"/> 
                        Sending Configurations
                    </h2>
                    <p className="text-slate-500 text-sm mt-1">Connect your email providers to start sending campaigns. Settings are auto-saved locally.</p>
                </div>

                <div className="flex border-b border-slate-200 bg-slate-50 overflow-x-auto">
                    {[
                        { id: ProviderType.GMAIL, label: 'Gmail / G-Suite' },
                        { id: ProviderType.YAHOO, label: 'Yahoo Mail' },
                        { id: ProviderType.SMTP, label: 'Custom SMTP' },
                        { id: ProviderType.AWS, label: 'AWS SES' }
                    ].map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => handleTabChange(tab.id)}
                            className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                                activeTab === tab.id 
                                ? 'border-indigo-600 text-indigo-700 bg-white' 
                                : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-100'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <div className="p-8">
                    {/* Identity Section */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8 pb-8 border-b border-slate-100">
                         <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Sender Name (Visible to recipient)</label>
                            <input 
                                type="text" 
                                value={senderName} 
                                onChange={(e) => setSenderName(e.target.value)}
                                className="w-full rounded-lg border border-slate-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 px-3 py-2" 
                            />
                        </div>
                         <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Bounce Handler Email (Return-Path)</label>
                            <input 
                                type="email" 
                                value={bounceEmail}
                                onChange={(e) => setBounceEmail(e.target.value)}
                                className="w-full rounded-lg border border-slate-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 px-3 py-2" 
                            />
                        </div>
                    </div>

                    {/* Gmail / Yahoo / Custom SMTP */}
                    {(activeTab === ProviderType.GMAIL || activeTab === ProviderType.YAHOO || activeTab === ProviderType.SMTP) && (
                        <div className="space-y-6">
                            {(activeTab === ProviderType.GMAIL || activeTab === ProviderType.YAHOO) && (
                                <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 flex gap-3 text-sm text-blue-800">
                                    <Info size={20} className="flex-shrink-0 mt-0.5" />
                                    <div>
                                        <p className="font-semibold mb-1">Using {activeTab === ProviderType.GMAIL ? 'Gmail' : 'Yahoo'} requires an App Password.</p>
                                        <p>To connect securely, do not use your login password. Go to your account security settings, enable 2FA, and generate a specific "App Password".</p>
                                    </div>
                                </div>
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">SMTP Host</label>
                                    <input 
                                        name="host" 
                                        value={form.host} 
                                        onChange={handleInputChange} 
                                        placeholder="smtp.example.com" 
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2" 
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Port</label>
                                    <input 
                                        name="port" 
                                        value={form.port} 
                                        onChange={handleInputChange} 
                                        placeholder="587" 
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2" 
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
                                    <input 
                                        name="user" 
                                        value={form.user} 
                                        onChange={handleInputChange} 
                                        placeholder="you@example.com"
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2" 
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">
                                        {activeTab === ProviderType.SMTP ? 'Password' : 'App Password'}
                                    </label>
                                    <input 
                                        type="password" 
                                        name="pass" 
                                        value={form.pass} 
                                        onChange={handleInputChange} 
                                        placeholder={activeTab === ProviderType.SMTP ? "Enter your email password" : "xxxx xxxx xxxx xxxx"}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2" 
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* AWS SES Configuration */}
                    {activeTab === ProviderType.AWS && (
                        <div className="space-y-6">
                             <div className="bg-orange-50 border border-orange-100 rounded-lg p-4 flex gap-3 text-sm text-orange-800">
                                <Info size={20} className="flex-shrink-0 mt-0.5" />
                                <div>
                                    <p className="font-semibold mb-1">AWS SES Requirements</p>
                                    <p>Your AWS Access Keys must have <code>ses:SendRawEmail</code> permissions.</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-slate-700 mb-1">From Email (Verified Identity)</label>
                                    <input 
                                        name="awsFromEmail" 
                                        value={form.awsFromEmail} 
                                        onChange={handleInputChange} 
                                        placeholder="verified@yourdomain.com"
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2" 
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">AWS Access Key ID</label>
                                    <input 
                                        name="awsKey" 
                                        value={form.awsKey} 
                                        onChange={handleInputChange} 
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono" 
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">AWS Secret Access Key</label>
                                    <input 
                                        type="password" 
                                        name="awsSecret" 
                                        value={form.awsSecret} 
                                        onChange={handleInputChange} 
                                        className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono" 
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-slate-700 mb-1">AWS Region</label>
                                    <select name="awsRegion" value={form.awsRegion} onChange={handleInputChange} className="w-full rounded-lg border border-slate-300 px-3 py-2">
                                        {AWS_REGIONS.map(region => (
                                            <option key={region} value={region.split(' ')[0]}>{region}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Action Buttons Section */}
                    <div className="mt-8 flex flex-col md:flex-row gap-4 items-center justify-between border-t border-slate-200 pt-6">
                        <div className="flex items-center gap-3 w-full md:w-auto">
                                <button 
                                onClick={handleTestOutbound}
                                disabled={isTestDisabled()}
                                className="px-4 py-2 bg-indigo-50 border border-indigo-200 text-indigo-700 font-medium rounded-lg hover:bg-indigo-100 disabled:opacity-50 flex items-center gap-2 transition-colors whitespace-nowrap"
                                >
                                {isTestingOutbound && <Loader2 size={16} className="animate-spin"/>}
                                {isTestingOutbound ? 'Verifying...' : 'Verify Login'}
                                </button>
                                
                                {outboundResult && (
                                    <span className={`flex items-center text-sm font-medium px-3 py-1.5 rounded-md ${outboundResult.success ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                                    {outboundResult.success ? <CheckCircle size={16} className="mr-1.5"/> : <AlertCircle size={16} className="mr-1.5"/>}
                                    {outboundResult.success ? 'Connected' : outboundResult.message}
                                    </span>
                                )}

                                <button 
                                    onClick={() => setShowTestEmail(!showTestEmail)}
                                    className="ml-2 px-4 py-2 bg-slate-100 border border-slate-200 text-slate-700 font-medium rounded-lg hover:bg-slate-200 flex items-center gap-2"
                                >
                                    <Send size={16} /> Send Test Email
                                </button>
                        </div>

                         <div className="flex items-center gap-3">
                            {saveStatus === 'saved' && <span className="text-green-600 text-sm font-medium animate-fade-in">Settings Saved!</span>}
                            <button 
                                onClick={handleSave}
                                className="px-6 py-2.5 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 shadow-sm flex items-center gap-2 disabled:opacity-50"
                            >
                                <Save size={18}/> Save Configuration
                            </button>
                        </div>
                    </div>
                    
                    {/* Test Email Modal / Area */}
                    {showTestEmail && (
                        <div className="mt-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
                             <h4 className="font-semibold text-slate-800 mb-2">Send a Real Test Email</h4>
                             <div className="flex gap-2">
                                <input 
                                    type="email" 
                                    placeholder="Enter recipient email address..."
                                    className="flex-1 rounded-lg border-slate-300"
                                    value={testRecipient}
                                    onChange={(e) => setTestRecipient(e.target.value)}
                                />
                                <button 
                                    onClick={handleSendTestEmail}
                                    disabled={sendingTest || !testRecipient}
                                    className="px-4 py-2 bg-indigo-600 text-white rounded-lg flex items-center gap-2 disabled:opacity-50"
                                >
                                    {sendingTest ? <Loader2 className="animate-spin" size={16}/> : <Send size={16}/>}
                                    Send
                                </button>
                             </div>
                             <p className="text-xs text-slate-500 mt-2">This will attempt to send an actual email using the configuration above.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default SmtpSettings;
import React, { useState, useEffect } from 'react';
import { 
  Users, Edit3, Settings, Calendar, CheckCircle, 
  UploadCloud, AlertTriangle, Wand2, Plus, Sparkles, Save, Play, Server
} from 'lucide-react';
import { generateSubjectLines, analyzeSpamScore, optimizeEmailContent } from '../services/geminiService';
import { validateContacts, saveCampaign, getCampaignById, getAccounts, getAudience, saveAudience } from '../services/mockService';
import { EmailVariant, SpamCheckResult, Campaign, CampaignStatus, EmailAccount, Contact } from '../types';

const steps = [
  { id: 1, label: 'Audience', icon: Users },
  { id: 2, label: 'Content', icon: Edit3 },
  { id: 3, label: 'Schedule', icon: Calendar },
  { id: 4, label: 'Review', icon: CheckCircle },
];

interface CampaignWizardProps {
    onComplete: () => void;
    onCancel: () => void;
    campaignId?: string | null;
}

const CampaignWizard: React.FC<CampaignWizardProps> = ({ onComplete, onCancel, campaignId }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [isGenerating, setIsGenerating] = useState(false);
  const [spamAnalysis, setSpamAnalysis] = useState<SpamCheckResult | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Data State
  const [accounts, setAccounts] = useState<EmailAccount[]>([]);
  const [existingContacts, setExistingContacts] = useState<Contact[]>([]);

  // Form State
  const [campaignName, setCampaignName] = useState("New Campaign " + new Date().toLocaleDateString());
  const [selectedAudienceSource, setSelectedAudienceSource] = useState<'upload' | 'existing'>('existing');
  const [audienceFile, setAudienceFile] = useState<File | null>(null);
  const [contactsCount, setContactsCount] = useState(0);
  const [selectedContactIds, setSelectedContactIds] = useState<string[]>([]);
  
  const [variants, setVariants] = useState<EmailVariant[]>([
    { id: '1', subject: '', body: 'Hi {{firstName}},\n\n...', weight: 100 }
  ]);
  const [selectedVariantId, setSelectedVariantId] = useState('1');
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  
  const [schedule, setSchedule] = useState({
      startDate: new Date().toISOString().split('T')[0],
      duration: 7, // Default 7 days
      startTime: '09:00',
      endTime: '17:00',
      timezone: 'Asia/Kolkata',
      days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      dailyLimit: 20,
      rampUp: true
  });

  const UNSUBSCRIBE_FOOTER = "\n\n--\nTo opt-out of future emails, please click here: {{unsubscribe_url}}";

  useEffect(() => {
    const init = async () => {
        const [accs, contacts] = await Promise.all([getAccounts(), getAudience()]);
        setAccounts(accs);
        setExistingContacts(contacts);
        if (accs.length > 0) setSelectedAccountId(accs[0].id);

        if (campaignId) {
            const c = await getCampaignById(campaignId);
            if (c) {
                setCampaignName(c.name);
                setContactsCount(c.contactsCount);
                setVariants(c.variants);
                setSelectedVariantId(c.variants[0]?.id || '1');
                setSchedule({...c.schedule, duration: c.schedule.duration || 7});
                if(c.accountId) setSelectedAccountId(c.accountId);
                if(c.audienceIds) setSelectedContactIds(c.audienceIds);
            }
        }
        setLoading(false);
    };
    init();
  }, [campaignId]);

  // Handlers
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
        const file = e.target.files[0];
        setAudienceFile(file);
        // Parse and save immediately to audience
        const newContacts = await validateContacts(file);
        await saveAudience([...existingContacts, ...newContacts]);
        setExistingContacts(prev => [...prev, ...newContacts]);
        
        // Select these new contacts
        const newIds = newContacts.map(c => c.id);
        setSelectedContactIds(newIds);
        setContactsCount(newContacts.length);
    }
  };

  const handleSelectAllExisting = () => {
      const ids = existingContacts.map(c => c.id);
      setSelectedContactIds(ids);
      setContactsCount(ids.length);
  }

  const activeVariant = variants.find(v => v.id === selectedVariantId) || variants[0];

  const updateVariant = (field: keyof EmailVariant, value: any) => {
    setVariants(prev => prev.map(v => v.id === selectedVariantId ? { ...v, [field]: value } : v));
  };

  const handleAiOptimize = async () => {
    if(!activeVariant.body && !activeVariant.subject) return;
    setIsGenerating(true);
    
    const optimized = await optimizeEmailContent(activeVariant.subject, activeVariant.body);
    updateVariant('subject', optimized.subject);
    updateVariant('body', optimized.body);

    if (!activeVariant.subject || activeVariant.subject.length < 5) {
        const suggestions = await generateSubjectLines("Cold Outreach", activeVariant.body, 1);
        if (suggestions.length > 0) updateVariant('subject', suggestions[0]);
    }
    
    setIsGenerating(false);
  };

  const handleSpamCheck = async () => {
     setSpamAnalysis(null);
     const result = await analyzeSpamScore(activeVariant.subject, activeVariant.body);
     setSpamAnalysis(result);
  };

  const addVariant = () => {
    const newId = (variants.length + 1).toString();
    setVariants([...variants, { id: newId, subject: '', body: '', weight: 0 }]);
    setSelectedVariantId(newId);
  };

  const handleSave = async (status: CampaignStatus) => {
      // Ensure unsubscribe link is present in all variants
      const finalVariants = variants.map(v => {
          if (!v.body.includes('{{unsubscribe_url}}') && !v.body.includes('unsubscribe')) {
              return { ...v, body: v.body + UNSUBSCRIBE_FOOTER };
          }
          return v;
      });

      // Get existing campaign to preserve sentContactIds if updating
      let existingCampaign: Campaign | undefined;
      if (campaignId) {
          existingCampaign = await getCampaignById(campaignId);
      }

      const newCampaign: Campaign = {
          id: campaignId || `camp-${Date.now()}`,
          name: campaignName,
          status: status,
          createdAt: existingCampaign ? existingCampaign.createdAt : new Date().toISOString(),
          accountId: selectedAccountId,
          stats: existingCampaign ? existingCampaign.stats : { sent: 0, opened: 0, replied: 0, bounced: 0 },
          schedule: {
              ...schedule,
              minDelay: 10, // Default 10 seconds for demo responsiveness
              maxDelay: 180,
          },
          variants: finalVariants,
          contactsCount: selectedContactIds.length,
          audienceIds: selectedContactIds,
          sentContactIds: existingCampaign ? existingCampaign.sentContactIds : []
      };
      
      await saveCampaign(newCampaign);
      onComplete();
  };

  if (loading) return <div className="p-10 text-center">Loading campaign details...</div>;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col h-[calc(100vh-140px)]">
      {/* Wizard Header */}
      <div className="border-b border-slate-200 p-6">
        <div className="flex items-center justify-between mb-6">
            <input 
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                className="text-xl font-bold text-slate-800 border-none focus:ring-0 p-0 hover:bg-slate-50 rounded px-2 -ml-2 w-full max-w-md"
            />
            <button onClick={onCancel} className="text-slate-400 hover:text-slate-600">Close</button>
        </div>
        <div className="flex items-center justify-between max-w-3xl mx-auto">
          {steps.map((step, idx) => (
            <div key={step.id} className="flex items-center">
              <div className={`
                flex items-center justify-center w-10 h-10 rounded-full border-2 
                ${currentStep === step.id ? 'border-indigo-600 bg-indigo-50 text-indigo-600' : 
                  currentStep > step.id ? 'border-green-500 bg-green-500 text-white' : 'border-slate-200 text-slate-400'}
                font-semibold transition-all duration-300
              `}>
                {currentStep > step.id ? <CheckCircle size={20} /> : <step.icon size={18} />}
              </div>
              <span className={`ml-3 text-sm font-medium ${currentStep === step.id ? 'text-indigo-900' : 'text-slate-500'}`}>
                {step.label}
              </span>
              {idx < steps.length - 1 && (
                <div className={`w-16 h-0.5 mx-4 ${currentStep > step.id + 1 ? 'bg-green-500' : 'bg-slate-200'}`}></div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Step Content */}
      <div className="flex-1 overflow-auto p-8 bg-slate-50/50">
        <div className="max-w-4xl mx-auto">
          
          {/* STEP 1: AUDIENCE */}
          {currentStep === 1 && (
            <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                    <button 
                        onClick={() => setSelectedAudienceSource('existing')}
                        className={`p-6 rounded-xl border-2 text-center transition-all ${selectedAudienceSource === 'existing' ? 'border-indigo-600 bg-indigo-50' : 'border-slate-200 bg-white hover:border-indigo-300'}`}
                    >
                        <Users size={32} className={`mx-auto mb-3 ${selectedAudienceSource === 'existing' ? 'text-indigo-600' : 'text-slate-400'}`} />
                        <h3 className="font-semibold text-slate-800">Use Existing Audience</h3>
                        <p className="text-sm text-slate-500 mt-1">{existingContacts.length} contacts available</p>
                    </button>
                    <button 
                        onClick={() => setSelectedAudienceSource('upload')}
                        className={`p-6 rounded-xl border-2 text-center transition-all ${selectedAudienceSource === 'upload' ? 'border-indigo-600 bg-indigo-50' : 'border-slate-200 bg-white hover:border-indigo-300'}`}
                    >
                        <UploadCloud size={32} className={`mx-auto mb-3 ${selectedAudienceSource === 'upload' ? 'text-indigo-600' : 'text-slate-400'}`} />
                        <h3 className="font-semibold text-slate-800">Upload New CSV</h3>
                        <p className="text-sm text-slate-500 mt-1">Import fresh prospects</p>
                    </button>
                </div>

                {selectedAudienceSource === 'existing' && (
                    <div className="bg-white p-6 rounded-xl border border-slate-200">
                        <div className="flex justify-between items-center mb-4">
                            <span className="font-medium text-slate-700">Select Contacts</span>
                            <button onClick={handleSelectAllExisting} className="text-sm text-indigo-600 font-medium">Select All ({existingContacts.length})</button>
                        </div>
                        <div className="max-h-60 overflow-auto border border-slate-100 rounded-lg">
                             <table className="w-full text-left text-sm">
                                <thead className="bg-slate-50 sticky top-0">
                                    <tr>
                                        <th className="p-3">Name</th>
                                        <th className="p-3">Email</th>
                                        <th className="p-3">Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {existingContacts.slice(0, 50).map(c => (
                                        <tr key={c.id} className="border-t border-slate-100">
                                            <td className="p-3">{c.firstName}</td>
                                            <td className="p-3">{c.email}</td>
                                            <td className="p-3 text-green-600">{c.status}</td>
                                        </tr>
                                    ))}
                                    {existingContacts.length > 50 && (
                                        <tr><td colSpan={3} className="p-3 text-center text-slate-400 italic">...and {existingContacts.length - 50} more</td></tr>
                                    )}
                                </tbody>
                             </table>
                        </div>
                        <div className="mt-4 p-3 bg-green-50 text-green-700 rounded-lg border border-green-200 flex items-center gap-2">
                             <CheckCircle size={18}/>
                             <span>Selected {selectedContactIds.length} recipients for this campaign.</span>
                        </div>
                    </div>
                )}

                {selectedAudienceSource === 'upload' && (
                     <div className="bg-white p-8 rounded-xl border border-dashed border-slate-300 text-center">
                         <label className="cursor-pointer block">
                            <span className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors">
                            Choose CSV File
                            </span>
                            <input type="file" className="hidden" accept=".csv,.xlsx" onChange={handleFileUpload} />
                         </label>
                         {audienceFile && (
                            <div className="mt-4 text-green-600 font-medium">
                                File Loaded: {audienceFile.name} ({contactsCount} contacts found)
                            </div>
                         )}
                     </div>
                )}
            </div>
          )}

          {/* STEP 2: CONTENT EDITOR */}
          {currentStep === 2 && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full">
              {/* Sidebar */}
              <div className="lg:col-span-1 space-y-4">
                 <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-slate-700">A/B Test Variants</label>
                    <button onClick={addVariant} className="text-xs text-indigo-600 font-medium hover:underline flex items-center">
                        <Plus size={12} className="mr-1"/> Add New
                    </button>
                 </div>
                 <div className="space-y-2">
                    {variants.map((v, i) => (
                        <div 
                            key={v.id} 
                            onClick={() => setSelectedVariantId(v.id)}
                            className={`p-3 rounded-lg border cursor-pointer transition-all ${selectedVariantId === v.id ? 'border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500' : 'border-slate-200 hover:border-indigo-300 bg-white'}`}
                        >
                            <div className="flex justify-between items-center mb-1">
                                <span className="font-medium text-sm text-slate-800">Variant {String.fromCharCode(65 + i)}</span>
                                <span className="text-xs bg-slate-100 px-2 py-0.5 rounded text-slate-600">50%</span>
                            </div>
                            <p className="text-xs text-slate-500 truncate">{v.subject || 'No subject'}</p>
                        </div>
                    ))}
                 </div>

                 {/* Deliverability Check */}
                 <div className="bg-white p-4 rounded-lg border border-slate-200 mt-6">
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-sm font-medium text-slate-700">Spam Check</span>
                        <button onClick={handleSpamCheck} className="text-xs text-indigo-600 hover:underline">Run Analysis</button>
                    </div>
                    {spamAnalysis ? (
                        <div>
                             <div className="flex items-center gap-2 mb-2">
                                <div className={`text-2xl font-bold ${spamAnalysis.score > 5 ? 'text-red-500' : 'text-green-500'}`}>
                                    {spamAnalysis.score}/10
                                </div>
                                <span className="text-xs text-slate-500">{spamAnalysis.score > 5 ? 'High Risk' : 'Excellent'}</span>
                            </div>
                            {spamAnalysis.warnings.length > 0 && (
                                <ul className="text-xs text-slate-600 space-y-1 list-disc pl-4">
                                    {spamAnalysis.warnings.map((w, i) => <li key={i}>{w}</li>)}
                                </ul>
                            )}
                        </div>
                    ) : (
                        <p className="text-xs text-slate-400 italic">Run analysis to check for spam triggers before sending.</p>
                    )}
                 </div>
              </div>

              {/* Main Editor */}
              <div className="lg:col-span-2 space-y-4">
                 <div className="flex justify-end">
                    <button 
                        onClick={handleAiOptimize}
                        disabled={isGenerating}
                        className="flex items-center gap-2 text-xs bg-purple-100 text-purple-700 px-3 py-1.5 rounded-full hover:bg-purple-200 transition-colors disabled:opacity-50"
                    >
                        <Sparkles size={14} className={isGenerating ? "animate-spin" : ""} />
                        Smart Optimize (Context Aware)
                    </button>
                 </div>
                 
                 <div className="space-y-2">
                    <label className="block text-sm font-medium text-slate-700">Subject Line</label>
                    <input 
                        type="text" 
                        className="w-full rounded-lg border-slate-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-sm py-2 px-3"
                        placeholder="Ex: Question about {{company}}"
                        value={activeVariant.subject}
                        onChange={(e) => updateVariant('subject', e.target.value)}
                    />
                 </div>

                 <div className="space-y-2 h-96 flex flex-col">
                    <div className="flex justify-between items-center">
                        <label className="block text-sm font-medium text-slate-700">Email Body</label>
                        <div className="flex gap-2 text-xs text-slate-500">
                             <button className="hover:text-indigo-600" onClick={() => updateVariant('body', activeVariant.body + ' {{firstName}}')}>+ Name</button>
                             <button className="hover:text-indigo-600" onClick={() => updateVariant('body', activeVariant.body + ' {{company}}')}>+ Company</button>
                        </div>
                    </div>
                    <textarea 
                        className="flex-1 w-full rounded-lg border-slate-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-sm p-4 font-mono leading-relaxed resize-none"
                        placeholder="Write your draft here (even rough ideas). Use 'Smart Optimize' to polish it."
                        value={activeVariant.body}
                        onChange={(e) => updateVariant('body', e.target.value)}
                    />
                    <div className="text-xs text-slate-400 bg-slate-50 p-2 rounded border border-slate-200 mt-2">
                        <span className="font-medium text-slate-500">Mandatory Footer:</span> 
                        <br/>--<br/>To opt-out of future emails, please click here: <span className="text-indigo-500">{'{{unsubscribe_url}}'}</span>
                    </div>
                 </div>
              </div>
            </div>
          )}

           {/* STEP 3: SCHEDULE & ACCOUNT */}
           {currentStep === 3 && (
            <div className="max-w-2xl mx-auto bg-white p-8 rounded-xl border border-slate-200">
                <div className="mb-8 p-4 bg-indigo-50 border border-indigo-100 rounded-lg">
                    <label className="block text-sm font-medium text-indigo-900 mb-2 flex items-center gap-2">
                        <Server size={16}/> Sending Account
                    </label>
                    {accounts.length > 0 ? (
                         <select 
                            value={selectedAccountId}
                            onChange={(e) => setSelectedAccountId(e.target.value)}
                            className="w-full rounded-lg border-indigo-200 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                        >
                            {accounts.map(acc => (
                                <option key={acc.id} value={acc.id}>
                                    {acc.email} ({acc.provider}) - Score: {acc.healthScore}
                                </option>
                            ))}
                        </select>
                    ) : (
                        <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
                            No email accounts connected. Please go to SMTP Settings.
                        </div>
                    )}
                </div>

                <h3 className="text-lg font-semibold text-slate-800 mb-6">Sending Schedule</h3>
                
                <div className="grid grid-cols-2 gap-6 mb-6">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Start Date</label>
                        <input 
                            type="date" 
                            value={schedule.startDate}
                            onChange={(e) => setSchedule({...schedule, startDate: e.target.value})}
                            className="w-full rounded-lg border-slate-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500" 
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Duration (Days)</label>
                        <div className="flex items-center gap-2">
                            <input 
                                type="number" 
                                min="1"
                                max="365"
                                value={schedule.duration}
                                onChange={(e) => setSchedule({...schedule, duration: parseInt(e.target.value)})}
                                className="w-full rounded-lg border-slate-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500" 
                            />
                        </div>
                    </div>
                </div>

                <div className="mb-6">
                     <label className="block text-sm font-medium text-slate-700 mb-2">Timezone</label>
                        <select 
                            value={schedule.timezone}
                            onChange={(e) => setSchedule({...schedule, timezone: e.target.value})}
                            className="w-full rounded-lg border-slate-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                        >
                            <option value="America/New_York">America/New_York (EST)</option>
                            <option value="Europe/London">Europe/London (GMT)</option>
                            <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                            <option value="Asia/Singapore">Asia/Singapore (SGT)</option>
                        </select>
                </div>

                <div className="space-y-4 mb-8">
                     <label className="block text-sm font-medium text-slate-700">Sending Window</label>
                     <div className="flex items-center gap-4">
                        <input 
                            type="time" 
                            value={schedule.startTime}
                            onChange={(e) => setSchedule({...schedule, startTime: e.target.value})}
                            className="rounded-lg border-slate-300 shadow-sm" 
                        />
                        <span className="text-slate-400">to</span>
                        <input 
                            type="time" 
                            value={schedule.endTime}
                            onChange={(e) => setSchedule({...schedule, endTime: e.target.value})}
                            className="rounded-lg border-slate-300 shadow-sm" 
                        />
                     </div>
                </div>

                <div className="mb-6">
                    <label className="block text-sm font-medium text-slate-700 mb-2">Daily Limit</label>
                    <div className="flex items-center gap-4">
                        <input 
                            type="number" 
                            value={schedule.dailyLimit}
                            onChange={(e) => setSchedule({...schedule, dailyLimit: Math.min(500, parseInt(e.target.value))})}
                            max={500}
                            className="w-24 rounded-lg border-slate-300 shadow-sm" 
                        />
                        <span className="text-sm text-slate-500">emails per day (Max 500)</span>
                    </div>
                    <input 
                        type="range" 
                        min="1" 
                        max="500" 
                        value={schedule.dailyLimit} 
                        onChange={(e) => setSchedule({...schedule, dailyLimit: parseInt(e.target.value)})}
                        className="w-full mt-2"
                    />
                </div>
            </div>
          )}

          {/* STEP 4: REVIEW */}
          {currentStep === 4 && (
             <div className="max-w-2xl mx-auto text-center py-10">
                <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
                    <CheckCircle size={40} />
                </div>
                <h2 className="text-2xl font-bold text-slate-800 mb-2">Ready to Launch!</h2>
                <p className="text-slate-600 mb-8">
                    Your campaign "{campaignName}" is set to start on <strong>{new Date(schedule.startDate).toLocaleDateString()}</strong>.
                    <br/>Running for <strong>{schedule.duration} days</strong>.
                    <br/>Targeting <strong>{contactsCount} contacts</strong> with <strong>{variants.length} variant(s)</strong>.
                    <br/>Sending from: <strong>{accounts.find(a => a.id === selectedAccountId)?.email || 'Unknown'}</strong>
                </p>
                <div className="flex justify-center gap-4">
                    <button 
                        onClick={() => handleSave(CampaignStatus.DRAFT)}
                        className="px-6 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium flex items-center gap-2"
                    >
                        <Save size={18}/> Save as Draft
                    </button>
                    <button 
                        onClick={() => handleSave(CampaignStatus.ACTIVE)}
                        disabled={!selectedAccountId || contactsCount === 0}
                        className="px-8 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium shadow-lg shadow-indigo-200 flex items-center gap-2 disabled:opacity-50"
                    >
                        <Play size={18}/> {campaignId ? 'Update & Launch' : 'Launch Campaign'}
                    </button>
                </div>
             </div>
          )}

        </div>
      </div>

      {/* Footer Controls */}
      <div className="bg-white p-6 border-t border-slate-200 flex justify-between items-center">
        <button 
          onClick={() => setCurrentStep(prev => Math.max(1, prev - 1))}
          disabled={currentStep === 1}
          className="px-6 py-2.5 rounded-lg border border-slate-300 text-slate-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50"
        >
          Back
        </button>
        {currentStep < 4 ? (
            <button 
            onClick={() => setCurrentStep(prev => Math.min(4, prev + 1))}
            className="px-6 py-2.5 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-700 shadow-md shadow-indigo-200"
            >
            Next Step
            </button>
        ) : null}
      </div>
    </div>
  );
};

export default CampaignWizard;
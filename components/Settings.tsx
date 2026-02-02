import React, { useState, useEffect } from 'react';
import { Save, Key, Globe, Lock, Eye, EyeOff } from 'lucide-react';
import { getGlobalSettings, saveGlobalSettings } from '../services/mockService';
import { GlobalSettings } from '../types';

const Settings: React.FC = () => {
    const [settings, setSettings] = useState<GlobalSettings>({
        orgName: '',
        globalDailyLimit: 500,
        blacklistDomains: '',
        geminiApiKey: ''
    });
    const [saveStatus, setSaveStatus] = useState<'saved' | null>(null);
    const [showKey, setShowKey] = useState(false);

    useEffect(() => {
        getGlobalSettings().then(setSettings);
    }, []);

    const handleChange = (field: keyof GlobalSettings, value: any) => {
        setSettings(prev => ({ ...prev, [field]: value }));
    };

    const handleSave = async () => {
        await saveGlobalSettings(settings);
        setSaveStatus('saved');
        setTimeout(() => setSaveStatus(null), 3000);
    };

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-6 border-b border-slate-200 bg-slate-50">
                    <h3 className="text-lg font-bold text-slate-800">Global Settings</h3>
                    <p className="text-slate-500 text-sm">Configure your default sending parameters and API keys.</p>
                </div>
                <div className="p-6 space-y-6">
                     <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Organization Name</label>
                        <input 
                            type="text" 
                            value={settings.orgName} 
                            onChange={(e) => handleChange('orgName', e.target.value)}
                            className="w-full max-w-md rounded-lg border-slate-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500" 
                        />
                     </div>
                     <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Global Daily Limit (Safety Cap)</label>
                        <input 
                            type="number" 
                            value={settings.globalDailyLimit}
                            onChange={(e) => handleChange('globalDailyLimit', parseInt(e.target.value))}
                            className="w-full max-w-xs rounded-lg border-slate-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500" 
                        />
                        <p className="text-xs text-slate-500 mt-1">Maximum emails allowed across all campaigns per day.</p>
                     </div>
                     
                     <div className="pt-6 border-t border-slate-100">
                        <h4 className="flex items-center gap-2 font-medium text-slate-800 mb-4">
                            <Key size={18} className="text-slate-400"/> API Configuration
                        </h4>
                        <div className="space-y-4">
                             <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Gemini API Key</label>
                                <div className="flex gap-2 max-w-md relative">
                                    <input 
                                        type={showKey ? "text" : "password"}
                                        value={settings.geminiApiKey || ''} 
                                        onChange={(e) => handleChange('geminiApiKey', e.target.value)}
                                        placeholder="Enter your Google Gemini API Key"
                                        className="flex-1 rounded-lg border-slate-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500" 
                                    />
                                    <button 
                                        onClick={() => setShowKey(!showKey)}
                                        className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                                    >
                                        {showKey ? <EyeOff size={16}/> : <Eye size={16}/>}
                                    </button>
                                </div>
                                <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                                    Required for AI Subject Line generation and Spam Analysis.
                                </p>
                             </div>
                        </div>
                     </div>
                </div>
                <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end items-center gap-3">
                    {saveStatus === 'saved' && <span className="text-green-600 text-sm font-medium animate-fade-in">Settings Saved!</span>}
                    <button 
                        onClick={handleSave}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 font-medium"
                    >
                        <Save size={18}/> Save Changes
                    </button>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                 <div className="p-6 border-b border-slate-200 bg-slate-50">
                    <h3 className="text-lg font-bold text-slate-800">Blacklist & Safety</h3>
                </div>
                <div className="p-6">
                    <label className="block text-sm font-medium text-slate-700 mb-2">Global Blacklist Domains</label>
                    <textarea 
                        className="w-full rounded-lg border-slate-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 h-32" 
                        value={settings.blacklistDomains}
                        onChange={(e) => handleChange('blacklistDomains', e.target.value)}
                    />
                    <p className="text-xs text-slate-500 mt-1">Comma separated domains to never email.</p>
                </div>
            </div>
        </div>
    );
};

export default Settings;
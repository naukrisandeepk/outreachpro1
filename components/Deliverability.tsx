import React, { useEffect, useState } from 'react';
import { ShieldCheck, Server, Globe, AlertCircle, Loader2 } from 'lucide-react';
import { getSystemHealth } from '../services/mockService';

const Deliverability: React.FC = () => {
    const [healthData, setHealthData] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadHealthData();
        const interval = setInterval(loadHealthData, 5000); // Poll for updates
        return () => clearInterval(interval);
    }, []);

    const loadHealthData = async () => {
        const data = await getSystemHealth();
        setHealthData(data);
        setLoading(false);
    };

    if (loading) {
        return (
            <div className="flex h-full items-center justify-center text-slate-400">
                <Loader2 className="animate-spin mr-2" /> Assessing system health...
            </div>
        )
    }

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
                    <div className={`p-3 rounded-full ${healthData.reputation > 80 ? 'bg-green-100 text-green-600' : 'bg-yellow-100 text-yellow-600'}`}>
                        <ShieldCheck size={24}/>
                    </div>
                    <div>
                        <h3 className="text-sm font-medium text-slate-500">Domain Reputation</h3>
                        <p className="text-2xl font-bold text-slate-800">
                            {healthData.reputation > 80 ? 'High' : 'Moderate'} ({healthData.reputation}/100)
                        </p>
                    </div>
                </div>
                 <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
                    <div className={`p-3 rounded-full ${healthData.dns.passing ? 'bg-blue-100 text-blue-600' : 'bg-red-100 text-red-600'}`}>
                        <Server size={24}/>
                    </div>
                    <div>
                        <h3 className="text-sm font-medium text-slate-500">SMTP Connection</h3>
                        <p className="text-2xl font-bold text-slate-800">{healthData.dns.passing ? 'Connected' : 'Disconnected'}</p>
                    </div>
                </div>
                 <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
                    <div className="p-3 bg-purple-100 text-purple-600 rounded-full">
                        <Globe size={24}/>
                    </div>
                    <div>
                        <h3 className="text-sm font-medium text-slate-500">Blacklist Status</h3>
                        <p className="text-2xl font-bold text-slate-800">Clean</p>
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-6 border-b border-slate-200">
                    <h3 className="text-lg font-bold text-slate-800">Health Checklist</h3>
                </div>
                <div className="divide-y divide-slate-100">
                    {[
                        { label: 'SMTP / DNS Configuration', ...healthData.dns },
                        { label: 'Warm-up Status', ...healthData.warmup },
                        { label: 'Spam Trap Hits', status: '0 Hits', desc: 'No spam traps detected in the last 30 days.', passing: true },
                        { label: 'Bounce Rate', ...healthData.bounce }
                    ].map((item, idx) => (
                         <div key={idx} className="p-6 flex justify-between items-center hover:bg-slate-50">
                            <div>
                                <h4 className="font-medium text-slate-800">{item.label}</h4>
                                <p className="text-sm text-slate-500">{item.desc}</p>
                            </div>
                            <span className={`px-3 py-1 text-sm font-medium rounded-full flex items-center gap-1
                                ${item.passing ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}
                            `}>
                                {item.passing ? <CheckIcon size={14}/> : <AlertCircle size={14}/>} {item.status}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
             {!healthData.dns.passing && (
                 <div className="bg-red-50 border border-red-100 rounded-lg p-6 flex gap-4">
                    <AlertCircle className="text-red-600 flex-shrink-0" />
                    <div>
                        <h4 className="text-red-800 font-bold mb-1">Action Required</h4>
                        <p className="text-red-700 text-sm">You have not connected an email provider yet. Please go to SMTP Settings and connect your Gmail, Yahoo, or SMTP account to start sending.</p>
                    </div>
                </div>
             )}
             {healthData.dns.passing && healthData.reputation > 80 && (
                <div className="bg-blue-50 border border-blue-100 rounded-lg p-6 flex gap-4">
                    <AlertCircle className="text-blue-600 flex-shrink-0" />
                    <div>
                        <h4 className="text-blue-800 font-bold mb-1">Recommendation</h4>
                        <p className="text-blue-700 text-sm">Your system is healthy. We recommend keeping the warm-up feature active if you plan to increase volume significantly.</p>
                    </div>
                </div>
             )}
        </div>
    );
};

const CheckIcon = ({size}: {size: number}) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
)

export default Deliverability;

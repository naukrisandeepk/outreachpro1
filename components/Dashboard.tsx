import React, { useEffect, useState } from 'react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import { ArrowUpRight, Mail, Eye, MousePointerClick, MessageSquare, Loader2 } from 'lucide-react';
import { getCampaigns, getAccounts } from '../services/mockService';
import { Campaign, EmailAccount } from '../types';

const Dashboard: React.FC = () => {
    const [stats, setStats] = useState({
        sent: 0,
        opened: 0,
        replied: 0,
        bounced: 0
    });
    const [chartData, setChartData] = useState<any[]>([]);
    const [accounts, setAccounts] = useState<EmailAccount[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadData = async () => {
            const [campaigns, accs] = await Promise.all([getCampaigns(), getAccounts()]);
            
            // Calculate Totals
            const totals = campaigns.reduce((acc, curr) => ({
                sent: acc.sent + curr.stats.sent,
                opened: acc.opened + curr.stats.opened,
                replied: acc.replied + curr.stats.replied,
                bounced: acc.bounced + curr.stats.bounced
            }), { sent: 0, opened: 0, replied: 0, bounced: 0 });
            
            setStats(totals);
            setAccounts(accs);

            // Generate Chart Data (Simple aggregation by date for demo, usually needs real daily logs)
            // Since we don't have daily logs in this simple mock, we'll project the totals over last few active days or just show current snapshot
            // For a better UX, we'll show a flat line or single point if no history.
            // Let's create a placeholder based on 'sentToday' relative to history.
            
            const today = new Date().toLocaleDateString('en-US', {weekday: 'short'});
            const mockChart = [
                { name: 'Prev', sent: 0, opened: 0 },
                { name: today, sent: totals.sent, opened: totals.opened }
            ];
            setChartData(mockChart);
            setLoading(false);
        };
        loadData();
        const interval = setInterval(loadData, 5000);
        return () => clearInterval(interval);
    }, []);

    if (loading) return <div className="p-10 flex justify-center"><Loader2 className="animate-spin text-indigo-600"/></div>;

    const StatCard = ({ title, value, sub, icon: Icon, color }: any) => (
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
            <div className="flex justify-between items-start mb-4">
            <div className={`p-3 rounded-lg ${color} bg-opacity-10`}>
                <Icon className={`w-6 h-6 ${color.replace('bg-', 'text-')}`} />
            </div>
            {/* <span className="flex items-center text-xs font-medium text-green-600 bg-green-50 px-2 py-1 rounded-full">
                <ArrowUpRight size={14} className="mr-1" /> --
            </span> */}
            </div>
            <div>
            <h3 className="text-slate-500 text-sm font-medium">{title}</h3>
            <p className="text-2xl font-bold text-slate-800 mt-1">{value}</p>
            <p className="text-slate-400 text-xs mt-1">{sub}</p>
            </div>
        </div>
    );

    const openRate = stats.sent > 0 ? ((stats.opened / stats.sent) * 100).toFixed(1) : '0.0';
    const replyRate = stats.sent > 0 ? ((stats.replied / stats.sent) * 100).toFixed(1) : '0.0';
    const bounceRate = stats.sent > 0 ? ((stats.bounced / stats.sent) * 100).toFixed(1) : '0.0';

    return (
        <div className="space-y-6">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard 
                title="Total Sent" 
                value={stats.sent.toLocaleString()} 
                sub="All campaigns" 
                icon={Mail} 
                color="bg-blue-500" 
            />
            <StatCard 
                title="Open Rate" 
                value={`${openRate}%`} 
                sub="Cumulative" 
                icon={Eye} 
                color="bg-purple-500" 
            />
            <StatCard 
                title="Reply Rate" 
                value={`${replyRate}%`} 
                sub={`${stats.replied} total replies`} 
                icon={MessageSquare} 
                color="bg-green-500" 
            />
            <StatCard 
                title="Bounce Rate" 
                value={`${bounceRate}%`} 
                sub={parseFloat(bounceRate) < 5 ? "Healthy" : "Attention Needed"} 
                icon={MousePointerClick} 
                color="bg-rose-500" 
            />
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Trend Chart */}
            <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-slate-800">Campaign Activity</h3>
            </div>
            <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                    <defs>
                    <linearGradient id="colorSent" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                    </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                    <Tooltip 
                        contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} 
                        labelStyle={{color: '#64748b'}}
                    />
                    <Area type="monotone" dataKey="sent" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#colorSent)" />
                </AreaChart>
                </ResponsiveContainer>
            </div>
            </div>

            {/* Deliverability by Provider */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-800 mb-6">Active Accounts</h3>
            <div className="space-y-6">
                {accounts.length === 0 ? (
                    <p className="text-slate-400 text-sm">No accounts connected.</p>
                ) : (
                    accounts.map((acc, idx) => (
                        <div key={idx}>
                            <div className="flex justify-between text-sm mb-1">
                                <span className="text-slate-700 font-medium truncate w-40">{acc.email}</span>
                                <span className="text-slate-500">{acc.healthScore}% Health</span>
                            </div>
                            <div className="w-full bg-slate-100 rounded-full h-2">
                                <div className="bg-green-500 h-2 rounded-full" style={{ width: `${acc.healthScore}%` }}></div>
                            </div>
                            <p className="text-xs text-slate-400 mt-1">
                                {acc.sentToday} / {acc.dailyLimit} sent today
                            </p>
                        </div>
                    ))
                )}
            </div>
            </div>
        </div>
        </div>
    );
};

export default Dashboard;
import React, { ReactNode } from 'react';
import { 
  LayoutDashboard, 
  Send, 
  Users, 
  Settings, 
  Mail, 
  ShieldCheck, 
  Server,
  FileBarChart
} from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

const Layout: React.FC<LayoutProps> = ({ children, activeTab, setActiveTab }) => {
  const navItems = [
    { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { id: 'campaigns', icon: Send, label: 'Campaigns' },
    { id: 'inbox', icon: Mail, label: 'Unified Inbox', badge: 3 },
    { id: 'audience', icon: Users, label: 'Audience' },
    { id: 'health', icon: ShieldCheck, label: 'Deliverability' },
    { id: 'settings', icon: Settings, label: 'Settings' },
    { id: 'smtp', icon: Server, label: 'SMTP Settings' },
    { id: 'reports', icon: FileBarChart, label: 'Reports' },
  ];

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900">
      {/* Sidebar */}
      <div className="w-64 bg-white border-r border-slate-200 flex flex-col shadow-sm z-10">
        <div className="p-6 flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold">
            OP
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-800">OutreachPro</span>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-md transition-all duration-200 group ${
                  isActive 
                    ? 'bg-indigo-50 text-indigo-700 font-medium' 
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon size={20} className={isActive ? 'text-indigo-600' : 'text-slate-400 group-hover:text-slate-600'} />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className="bg-indigo-100 text-indigo-700 text-xs font-semibold px-2 py-0.5 rounded-full">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100">
          <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
              <span className="text-xs font-semibold text-slate-700">System Healthy</span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-1.5 mb-1">
              <div className="bg-green-500 h-1.5 rounded-full" style={{ width: '92%' }}></div>
            </div>
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>Reputation</span>
              <span>92/100</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 sticky top-0 z-20">
            <h1 className="text-xl font-semibold text-slate-800 capitalize">{activeTab.replace('smtp', 'SMTP Settings')}</h1>
            <div className="flex items-center gap-4">
                <button className="text-sm font-medium text-slate-600 hover:text-indigo-600">Documentation</button>
                <div className="h-8 w-8 rounded-full bg-indigo-100 border border-indigo-200 text-indigo-700 flex items-center justify-center font-bold text-sm">
                    JS
                </div>
            </div>
        </header>
        <div className="p-8 max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;

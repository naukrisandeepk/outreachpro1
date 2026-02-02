import React, { useEffect, useState } from 'react';
import { Campaign, CampaignStatus } from '../types';
import { getCampaigns, updateCampaignStatus, deleteCampaign } from '../services/mockService';
import { Play, Pause, Edit3, Plus, Calendar, AlertCircle, Trash2 } from 'lucide-react';

interface CampaignListProps {
  onCreateNew: () => void;
  onEdit: (id: string) => void;
}

const CampaignList: React.FC<CampaignListProps> = ({ onCreateNew, onEdit }) => {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCampaigns();
    const interval = setInterval(loadCampaigns, 30000); 
    return () => clearInterval(interval);
  }, []);

  const loadCampaigns = async () => {
    const data = await getCampaigns();
    setCampaigns(data.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    setLoading(false);
  };

  const toggleStatus = async (e: React.MouseEvent, id: string, currentStatus: CampaignStatus) => {
      e.stopPropagation();
      const newStatus = currentStatus === CampaignStatus.ACTIVE ? CampaignStatus.PAUSED : CampaignStatus.ACTIVE;
      await updateCampaignStatus(id, newStatus);
      await loadCampaigns();
  };

  const handleDelete = async (e: React.MouseEvent, id: string) => {
      e.stopPropagation();
      if(window.confirm("Are you sure you want to delete this campaign? This cannot be undone.")) {
          await deleteCampaign(id);
          await loadCampaigns();
      }
  }

  const handleEdit = (e: React.MouseEvent, id: string) => {
      e.stopPropagation();
      onEdit(id);
  }

  if (loading) return <div className="p-10 text-center text-slate-500">Loading campaigns...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
           <h2 className="text-2xl font-bold text-slate-800">Campaigns</h2>
           <p className="text-slate-500 text-sm">Manage your outreach and view performance.</p>
        </div>
        <button 
          onClick={onCreateNew}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 font-medium"
        >
          <Plus size={18} /> New Campaign
        </button>
      </div>

      <div className="grid gap-4">
        {campaigns.map((campaign) => (
          <div key={campaign.id} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start mb-4">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h3 className="text-lg font-semibold text-slate-800">{campaign.name}</h3>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium 
                    ${campaign.status === CampaignStatus.ACTIVE ? 'bg-green-100 text-green-700' : 
                      campaign.status === CampaignStatus.PAUSED ? 'bg-yellow-100 text-yellow-700' : 
                      'bg-slate-100 text-slate-600'}`}>
                    {campaign.status}
                  </span>
                </div>
                <div className="flex items-center gap-4 text-xs text-slate-500">
                    <span className="flex items-center gap-1"><Calendar size={12}/> Created: {new Date(campaign.createdAt).toLocaleDateString()}</span>
                    <span>•</span>
                    <span>{campaign.contactsCount} Contacts</span>
                     <span>•</span>
                    <span>{campaign.schedule.timezone}</span>
                </div>
              </div>
              <div className="flex gap-2">
                 <button 
                    onClick={(e) => handleEdit(e, campaign.id)}
                    className="p-2 hover:bg-slate-100 rounded-lg text-slate-500" 
                    title="Edit Campaign"
                 >
                    <Edit3 size={18} />
                 </button>
                 {campaign.status === CampaignStatus.ACTIVE ? (
                    <button 
                        onClick={(e) => toggleStatus(e, campaign.id, campaign.status)}
                        className="p-2 hover:bg-yellow-50 rounded-lg text-yellow-600" 
                        title="Pause Campaign"
                    >
                        <Pause size={18} />
                    </button>
                 ) : (
                    <button 
                        onClick={(e) => toggleStatus(e, campaign.id, campaign.status)}
                        className="p-2 hover:bg-green-50 rounded-lg text-green-600" 
                        title={campaign.status === CampaignStatus.DRAFT ? "Start Campaign" : "Resume Campaign"}
                    >
                        <Play size={18} />
                    </button>
                 )}
                 <button 
                    onClick={(e) => handleDelete(e, campaign.id)}
                    className="p-2 hover:bg-red-50 rounded-lg text-red-500" 
                    title="Delete Campaign"
                 >
                    <Trash2 size={18} />
                 </button>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mb-4">
                <div className="flex justify-between text-xs mb-1 text-slate-600">
                    <span>Progress ({campaign.contactsCount > 0 ? Math.round((campaign.stats.sent / campaign.contactsCount) * 100) : 0}%)</span>
                    <span>{campaign.stats.sent} / {campaign.contactsCount} Sent</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div 
                        className="bg-indigo-600 h-2 rounded-full transition-all duration-500" 
                        style={{ width: `${campaign.contactsCount > 0 ? (campaign.stats.sent / campaign.contactsCount) * 100 : 0}%` }}
                    ></div>
                </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-4 gap-4 pt-4 border-t border-slate-100">
                <div className="text-center">
                    <p className="text-xs text-slate-400 uppercase font-semibold">Open Rate</p>
                    <p className="text-lg font-bold text-slate-800">
                        {campaign.stats.sent > 0 ? Math.round((campaign.stats.opened / campaign.stats.sent) * 100) : 0}%
                    </p>
                </div>
                <div className="text-center">
                    <p className="text-xs text-slate-400 uppercase font-semibold">Reply Rate</p>
                    <p className="text-lg font-bold text-slate-800">
                         {campaign.stats.sent > 0 ? Math.round((campaign.stats.replied / campaign.stats.sent) * 100) : 0}%
                    </p>
                </div>
                 <div className="text-center">
                    <p className="text-xs text-slate-400 uppercase font-semibold">Sent Today</p>
                    <p className="text-lg font-bold text-slate-800">{Math.round(campaign.stats.sent * 0.1)}</p>
                </div>
                 <div className="text-center">
                    <p className="text-xs text-slate-400 uppercase font-semibold">Est. Finish</p>
                    <p className="text-sm font-medium text-slate-800 mt-1">3 Days</p>
                </div>
            </div>
          </div>
        ))}

        {campaigns.length === 0 && (
            <div className="text-center py-20 bg-slate-50 border border-dashed border-slate-300 rounded-xl">
                <h3 className="text-slate-500 font-medium mb-2">No campaigns yet</h3>
                <button onClick={onCreateNew} className="text-indigo-600 hover:underline">Create your first campaign</button>
            </div>
        )}
      </div>

      <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 text-sm text-blue-800 flex items-start gap-2">
          <AlertCircle size={16} className="mt-0.5 shrink-0"/>
          <span>
              <strong>Note:</strong> Active campaigns will simulate sending activity over time to demonstrate functionality. You can also send real test emails in the SMTP Settings.
          </span>
      </div>
    </div>
  );
};

export default CampaignList;
import React, { useState, useEffect } from 'react';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import CampaignWizard from './components/CampaignWizard';
import CampaignList from './components/CampaignList';
import Inbox from './components/Inbox';
import Audience from './components/Audience';
import Deliverability from './components/Deliverability';
import Settings from './components/Settings';
import SmtpSettings from './components/SmtpSettings';
import Reports from './components/Reports';
import { processActiveCampaigns } from './services/mockService';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isCreatingCampaign, setIsCreatingCampaign] = useState(false);
  const [editingCampaignId, setEditingCampaignId] = useState<string | null>(null);

  useEffect(() => {
    // Start the campaign processing loop
    // Runs every 10 seconds to check for emails that need sending
    const interval = setInterval(() => {
      processActiveCampaigns().catch(console.error);
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  const handleEditCampaign = (id: string) => {
      setEditingCampaignId(id);
      setIsCreatingCampaign(true);
      setActiveTab('campaigns'); // Ensure tab is active
  };

  const handleCreateNew = () => {
      setEditingCampaignId(null);
      setIsCreatingCampaign(true);
  }

  const handleCloseWizard = () => {
      setIsCreatingCampaign(false);
      setEditingCampaignId(null);
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'campaigns':
        if (isCreatingCampaign) {
            return (
                <CampaignWizard 
                    onComplete={handleCloseWizard}
                    onCancel={handleCloseWizard}
                    campaignId={editingCampaignId}
                />
            );
        }
        return <CampaignList onCreateNew={handleCreateNew} onEdit={handleEditCampaign} />;
      case 'inbox':
        return <Inbox />;
      case 'audience':
        return <Audience />;
      case 'health':
        return <Deliverability />;
      case 'settings':
         return <Settings />;
      case 'smtp':
         return <SmtpSettings />;
      case 'reports':
         return <Reports />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <Layout activeTab={activeTab} setActiveTab={(tab) => {
        setActiveTab(tab);
        // Reset creating state if navigating away from campaigns
        if (tab !== 'campaigns') {
            setIsCreatingCampaign(false);
            setEditingCampaignId(null);
        }
    }}>
      {renderContent()}
    </Layout>
  );
};

export default App;
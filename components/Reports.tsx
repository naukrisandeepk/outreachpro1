import React, { useEffect, useState } from 'react';
import { Download, AlertTriangle, CheckCircle, Clock, Shield } from 'lucide-react';
import { getReports } from '../services/mockService';
import { ErrorReport } from '../types';

const Reports: React.FC = () => {
    const [reports, setReports] = useState<ErrorReport[]>([]);

    useEffect(() => {
        getReports().then(setReports);
    }, []);

    const handleDownload = () => {
         if (reports.length === 0) return;
        const headers = ["timestamp", "campaignName", "recipient", "errorType", "message"];
        const csvContent = "data:text/csv;charset=utf-8," 
            + headers.join(",") + "\n" 
            + reports.map(r => `${r.timestamp},${r.campaignName},${r.recipient},${r.errorType},"${r.message}"`).join("\n");

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "error_reports.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                     <h2 className="text-2xl font-bold text-slate-800">Sending Reports</h2>
                     <p className="text-slate-500 text-sm">Detailed logs of delivery errors, bounces, and blocks.</p>
                </div>
                <button 
                    onClick={handleDownload}
                    disabled={reports.length === 0}
                    className="flex items-center gap-2 px-4 py-2 bg-indigo-600 rounded-lg text-white hover:bg-indigo-700 font-medium disabled:opacity-50"
                >
                    <Download size={18}/> Download CSV
                </button>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <table className="w-full text-left">
                    <thead className="bg-slate-50 border-b border-slate-200">
                        <tr>
                            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">Timestamp</th>
                            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">Campaign</th>
                            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">Recipient</th>
                            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">Type</th>
                            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">Message</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {reports.length > 0 ? reports.map((report) => (
                            <tr key={report.id} className="hover:bg-slate-50">
                                <td className="px-6 py-4 text-sm text-slate-500">{new Date(report.timestamp).toLocaleString()}</td>
                                <td className="px-6 py-4 text-sm font-medium text-slate-800">{report.campaignName}</td>
                                <td className="px-6 py-4 text-sm text-slate-500">{report.recipient}</td>
                                <td className="px-6 py-4 text-sm">
                                    <span className={`px-2 py-1 rounded-full text-xs font-medium 
                                        ${report.errorType === 'BOUNCE' ? 'bg-red-100 text-red-700' : 
                                          report.errorType === 'SPAM_BLOCK' ? 'bg-orange-100 text-orange-700' : 
                                          'bg-yellow-100 text-yellow-700'}`}>
                                        {report.errorType}
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-sm text-slate-500 max-w-xs truncate" title={report.message}>{report.message}</td>
                            </tr>
                        )) : (
                            <tr>
                                <td colSpan={5} className="px-6 py-12 text-center text-slate-400">
                                    <div className="flex flex-col items-center">
                                        <CheckCircle size={32} className="mb-2 text-green-400"/>
                                        <p>No errors reported. Your campaigns are running smoothly.</p>
                                    </div>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <div className="grid grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-xl border border-slate-200">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-red-100 text-red-600 rounded-lg"><AlertTriangle size={20}/></div>
                        <h3 className="font-semibold text-slate-700">Hard Bounces</h3>
                    </div>
                    <p className="text-3xl font-bold text-slate-900">{reports.filter(r => r.errorType === 'BOUNCE').length}</p>
                </div>
                <div className="bg-white p-6 rounded-xl border border-slate-200">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-orange-100 text-orange-600 rounded-lg"><Shield size={20}/></div>
                        <h3 className="font-semibold text-slate-700">Spam Blocks</h3>
                    </div>
                    <p className="text-3xl font-bold text-slate-900">{reports.filter(r => r.errorType === 'SPAM_BLOCK').length}</p>
                </div>
                 <div className="bg-white p-6 rounded-xl border border-slate-200">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-yellow-100 text-yellow-600 rounded-lg"><Clock size={20}/></div>
                        <h3 className="font-semibold text-slate-700">Timeouts</h3>
                    </div>
                    <p className="text-3xl font-bold text-slate-900">{reports.filter(r => r.errorType === 'TIMEOUT').length}</p>
                </div>
            </div>
        </div>
    );
};

export default Reports;
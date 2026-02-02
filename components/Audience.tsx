import React, { useEffect, useState, useRef } from 'react';
import { Contact } from '../types';
import { getAudience, validateContacts, saveAudience, deleteContacts } from '../services/mockService';
import { Search, Filter, Download, Upload, Trash2, CheckSquare, Square } from 'lucide-react';

const Audience: React.FC = () => {
    const [contacts, setContacts] = useState<Contact[]>([]);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [searchTerm, setSearchTerm] = useState('');
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        loadContacts();
    }, []);

    const loadContacts = async () => {
        const data = await getAudience();
        setContacts(data);
    };

    const handleImportClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            const newContacts = await validateContacts(file);
            const updatedContacts = [...contacts, ...newContacts];
            await saveAudience(updatedContacts);
            setContacts(updatedContacts);
            if(fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleExport = () => {
        if (contacts.length === 0) return;

        const headers = ["firstName", "email", "company", "status"];
        const csvContent = "data:text/csv;charset=utf-8," 
            + headers.join(",") + "\n" 
            + contacts.map(c => `${c.firstName},${c.email},${c.company || ''},${c.status}`).join("\n");

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "contacts_export.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const toggleSelection = (id: string) => {
        const newSelected = new Set(selectedIds);
        if (newSelected.has(id)) {
            newSelected.delete(id);
        } else {
            newSelected.add(id);
        }
        setSelectedIds(newSelected);
    };

    const toggleSelectAll = () => {
        if (selectedIds.size === filteredContacts.length) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(filteredContacts.map(c => c.id)));
        }
    };

    const handleDelete = async () => {
        if (selectedIds.size === 0) return;
        if (window.confirm(`Are you sure you want to delete ${selectedIds.size} contacts?`)) {
            const idsToDelete = Array.from(selectedIds) as string[];
            await deleteContacts(idsToDelete);
            
            // Immediately update local state without waiting for re-fetch
            const newContacts = contacts.filter(c => !selectedIds.has(c.id));
            setContacts(newContacts);
            setSelectedIds(new Set());
        }
    };

    const filteredContacts = contacts.filter(c => 
        c.firstName.toLowerCase().includes(searchTerm.toLowerCase()) || 
        c.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.company?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col h-[calc(100vh-140px)]">
            <div className="p-6 border-b border-slate-200 flex justify-between items-center">
                <h2 className="text-xl font-bold text-slate-800">All Contacts ({contacts.length})</h2>
                <div className="flex gap-3">
                    <input 
                        type="file" 
                        ref={fileInputRef} 
                        onChange={handleFileChange} 
                        className="hidden" 
                        accept=".csv,.xlsx"
                    />
                    {selectedIds.size > 0 && (
                        <button 
                            onClick={handleDelete}
                            className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 border border-red-200 rounded-lg hover:bg-red-100 text-sm font-medium"
                        >
                            <Trash2 size={16}/> Delete ({selectedIds.size})
                        </button>
                    )}
                    <button 
                        onClick={handleImportClick}
                        className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 text-sm font-medium"
                    >
                        <Upload size={16}/> Import CSV
                    </button>
                    <button 
                        onClick={handleExport}
                        className="flex items-center gap-2 px-4 py-2 bg-indigo-600 rounded-lg text-white hover:bg-indigo-700 text-sm font-medium"
                    >
                        <Download size={16}/> Export
                    </button>
                </div>
            </div>
            
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex gap-4">
                 <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
                        <input 
                            type="text" 
                            placeholder="Search contacts..." 
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500" 
                        />
                 </div>
                 <button className="flex items-center gap-2 px-4 py-2 border border-slate-300 bg-white rounded-lg text-slate-700 hover:bg-slate-50 text-sm">
                    <Filter size={16}/> Filters
                 </button>
            </div>

            <div className="flex-1 overflow-auto">
                {contacts.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-400">
                        <Upload size={48} className="mb-4 text-slate-200" />
                        <p className="text-lg font-medium text-slate-500">No contacts yet</p>
                        <p className="text-sm">Import a CSV file to get started</p>
                    </div>
                ) : (
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-slate-50 sticky top-0 z-10">
                            <tr>
                                <th className="px-6 py-3 w-10">
                                    <button onClick={toggleSelectAll} className="text-slate-500 hover:text-indigo-600">
                                        {filteredContacts.length > 0 && selectedIds.size === filteredContacts.length ? 
                                            <CheckSquare size={18} className="text-indigo-600" /> : <Square size={18} />
                                        }
                                    </button>
                                </th>
                                <th className="px-6 py-3 text-xs font-medium text-slate-500 uppercase">Name</th>
                                <th className="px-6 py-3 text-xs font-medium text-slate-500 uppercase">Email</th>
                                <th className="px-6 py-3 text-xs font-medium text-slate-500 uppercase">Company</th>
                                <th className="px-6 py-3 text-xs font-medium text-slate-500 uppercase">Status</th>
                                <th className="px-6 py-3 text-xs font-medium text-slate-500 uppercase">Added</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filteredContacts.map((contact) => (
                                <tr key={contact.id} className={`hover:bg-slate-50 ${selectedIds.has(contact.id) ? 'bg-indigo-50' : ''}`}>
                                    <td className="px-6 py-4">
                                        <button onClick={() => toggleSelection(contact.id)} className="text-slate-400 hover:text-indigo-600">
                                            {selectedIds.has(contact.id) ? 
                                                <CheckSquare size={18} className="text-indigo-600" /> : <Square size={18} />
                                            }
                                        </button>
                                    </td>
                                    <td className="px-6 py-4 text-sm font-medium text-slate-900">{contact.firstName} {contact.lastName}</td>
                                    <td className="px-6 py-4 text-sm text-slate-500">{contact.email}</td>
                                    <td className="px-6 py-4 text-sm text-slate-500">{contact.company || '-'}</td>
                                    <td className="px-6 py-4 text-sm">
                                        <span className={`px-2 py-1 rounded-full text-xs font-medium 
                                            ${contact.status === 'valid' ? 'bg-green-100 text-green-700' : 
                                            contact.status === 'invalid' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>
                                            {contact.status}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-sm text-slate-500">{new Date(contact.addedAt).toLocaleDateString()}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
};

export default Audience;
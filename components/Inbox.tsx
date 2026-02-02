import React, { useState, useEffect } from 'react';
import { Search, Inbox as InboxIcon, Star, Send, Trash2, Reply } from 'lucide-react';
import { getInboxMessages, markMessageRead } from '../services/mockService';
import { InboxMessage } from '../types';

const Inbox: React.FC = () => {
    const [messages, setMessages] = useState<InboxMessage[]>([]);
    const [selectedEmail, setSelectedEmail] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadMessages();
        const interval = setInterval(loadMessages, 5000); // Poll for new replies
        return () => clearInterval(interval);
    }, []);

    const loadMessages = async () => {
        const data = await getInboxMessages();
        setMessages(data);
        setLoading(false);
    };

    const handleSelectEmail = async (id: string) => {
        setSelectedEmail(id);
        const msg = messages.find(m => m.id === id);
        if (msg && !msg.read) {
            await markMessageRead(id);
            setMessages(prev => prev.map(m => m.id === id ? {...m, read: true} : m));
        }
    };

    const selectedMessage = messages.find(m => m.id === selectedEmail);

    return (
        <div className="flex h-[calc(100vh-140px)] bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
            {/* Thread List */}
            <div className="w-1/3 border-r border-slate-200 flex flex-col">
                <div className="p-4 border-b border-slate-200">
                    <div className="relative">
                        <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
                        <input type="text" placeholder="Search inbox..." className="w-full pl-10 pr-4 py-2 bg-slate-50 border-none rounded-lg focus:ring-1 focus:ring-indigo-500" />
                    </div>
                </div>
                <div className="flex-1 overflow-auto">
                    {messages.length === 0 ? (
                        <div className="p-8 text-center text-slate-500">
                            No replies yet.
                        </div>
                    ) : (
                        messages.map(email => (
                            <div 
                                key={email.id} 
                                onClick={() => handleSelectEmail(email.id)}
                                className={`p-4 border-b border-slate-100 cursor-pointer hover:bg-slate-50 ${selectedEmail === email.id ? 'bg-indigo-50 border-l-4 border-l-indigo-600' : ''}`}
                            >
                                <div className="flex justify-between mb-1">
                                    <span className={`font-medium text-sm ${!email.read ? 'text-slate-900' : 'text-slate-600'}`}>{email.from}</span>
                                    <span className="text-xs text-slate-400">{email.time}</span>
                                </div>
                                <div className={`text-sm mb-1 ${!email.read ? 'font-semibold text-slate-800' : 'text-slate-600'}`}>{email.subject}</div>
                                <div className="text-xs text-slate-500 truncate">{email.preview}</div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Email Detail */}
            <div className="flex-1 flex flex-col bg-slate-50">
                {selectedMessage ? (
                    <>
                        <div className="p-6 bg-white border-b border-slate-200 flex justify-between items-start">
                            <div>
                                <h2 className="text-xl font-bold text-slate-800 mb-2">{selectedMessage.subject}</h2>
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-indigo-100 text-indigo-700 rounded-full flex items-center justify-center font-bold">
                                        {selectedMessage.from[0]}
                                    </div>
                                    <div>
                                        <div className="font-medium text-slate-900">{selectedMessage.from}</div>
                                        <div className="text-xs text-slate-500">{selectedMessage.email}</div>
                                    </div>
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <button className="p-2 text-slate-400 hover:bg-slate-100 rounded-lg"><Star size={20}/></button>
                                <button className="p-2 text-slate-400 hover:bg-slate-100 rounded-lg"><Trash2 size={20}/></button>
                            </div>
                        </div>
                        <div className="flex-1 p-8 overflow-auto">
                            <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
                                {selectedMessage.fullBody || selectedMessage.preview}
                            </p>
                        </div>
                        <div className="p-4 bg-white border-t border-slate-200">
                             <div className="border border-slate-200 rounded-lg p-2 focus-within:ring-2 focus-within:ring-indigo-500 transition-shadow">
                                <textarea className="w-full border-none focus:ring-0 text-sm p-2 h-20 resize-none" placeholder="Write a reply..."></textarea>
                                <div className="flex justify-between items-center px-2 pb-1">
                                    <div className="text-xs text-slate-400">Press Cmd+Enter to send</div>
                                    <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-1.5 rounded-lg flex items-center gap-2 text-sm font-medium">
                                        <Send size={16}/> Send Reply
                                    </button>
                                </div>
                             </div>
                        </div>
                    </>
                ) : (
                    <div className="flex flex-col items-center justify-center h-full text-slate-400">
                        <InboxIcon size={64} className="mb-4 text-slate-300"/>
                        <p>Select an email to view details</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Inbox;
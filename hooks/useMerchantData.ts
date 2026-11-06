
import { useState, useEffect } from 'react';
import { Customer, Transaction, Subscription, PaymentStatus, Frequency } from '../types';

interface MerchantData {
    members: Customer[];
    transactions: Transaction[];
    subscriptions: Subscription[];
    notifications: any[];
    settings: {
        businessName: string;
        email: string;
        phone: string;
        address: string;
        website: string;
        logo: string;
    };
}

const STORAGE_KEY = 'fayekou_merchant_data';

export const INITIAL_DATA: MerchantData = {
    members: [
        { id: '1', name: 'Malick Sy', phone: '+221 77 450 12 34', email: 'malick@gmail.com', status: 'active', merchantId: '1' },
        { id: '2', name: 'Coumba Kane', phone: '+221 78 123 45 67', email: 'coumba.k@orange.sn', status: 'active', merchantId: '1' },
        { id: '3', name: 'Gabriel Sarr', phone: '+221 78 123 45 67', email: 'gabriel.s@orange.sn', status: 'active', merchantId: '1' },
        { id: '4', name: 'cheikh Diop', phone: '+221 78 123 45 67', email: 'cheikhDiop.s@orange.sn', status: 'active', merchantId: '1' },
    ],
    transactions: [
        { id: 'TX-9021', customerName: 'Malick Sy', customerId: '1', amount: 25000, status: PaymentStatus.SUCCESS, createdAt: new Date().toISOString(), provider: 'wave', reference: 'REF-001', currency: 'XOF', description: 'Paiement Mensuel' },
        { id: 'TX-9022', customerName: 'Coumba Kane', customerId: '2', amount: 45000, status: PaymentStatus.PENDING, createdAt: new Date().toISOString(), provider: 'om', reference: 'REF-002', currency: 'XOF', description: 'Achat Pro' },
    ],
    subscriptions: [
        { id: '1', title: 'Plan Mensuel (Basic)', amount: 5000, frequency: Frequency.MONTHLY, status: 'active', nextBillingDate: '2024-03-22', channel: 'wave', progress: 45, customerCount: 120 },
        { id: '2', title: 'Plan Trimestriel (Pro)', amount: 13500, frequency: Frequency.QUARTERLY, status: 'active', nextBillingDate: '2024-04-15', channel: 'om', progress: 0, customerCount: 45 },
    ],
    notifications: [
        { id: 1, type: 'PAYMENT', title: 'Paiement Confirmé', desc: 'Malick Sy a payé 25,000 FCFA', time: 'À l\'instant', status: 'success' },
    ],
    settings: {
        businessName: 'Xarala Academy',
        email: 'contact@xarala.sn',
        phone: '+221 33 000 00 00',
        address: 'Dakar, Sénégal',
        website: 'https://xarala.sn',
        logo: '',
    }
};

// Les anciennes données enregistrées contiennent plusieurs membres avec le même id
const dedupeMemberIds = (members: Customer[]): Customer[] => {
    const seen = new Set<string>();
    return members.map(m => {
        if (!seen.has(m.id)) {
            seen.add(m.id);
            return m;
        }
        const id = Math.random().toString(36).substring(7);
        seen.add(id);
        return { ...m, id };
    });
};

const loadData = (): MerchantData => {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (!saved) return INITIAL_DATA;
        const parsed = JSON.parse(saved);
        // Robust merge to ensure all expected keys exist
        const merged: MerchantData = {
            ...INITIAL_DATA,
            ...parsed,
            settings: {
                ...INITIAL_DATA.settings,
                ...(parsed.settings || {})
            }
        };
        return { ...merged, members: dedupeMemberIds(merged.members) };
    } catch (e) {
        console.error("Error loading merchant data:", e);
        return INITIAL_DATA;
    }
};

export const useMerchantData = () => {
    const [data, setData] = useState<MerchantData>(loadData);

    useEffect(() => {
        const serialized = JSON.stringify(data);
        if (localStorage.getItem(STORAGE_KEY) !== serialized) {
            localStorage.setItem(STORAGE_KEY, serialized);
        }
    }, [data]);

    // Synchronise les onglets : un paiement fait sur /pay/... apparaît dans le tableau de bord ouvert ailleurs
    useEffect(() => {
        const onStorage = (e: StorageEvent) => {
            if (e.key === STORAGE_KEY) setData(loadData());
        };
        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
    }, []);

    // Actions
    const addMember = (member: Omit<Customer, 'id' | 'merchantId' | 'status'>) => {
        const newMember: Customer = {
            ...member,
            id: Math.random().toString(36).substring(7),
            status: 'active',
            merchantId: '1'
        };
        setData(prev => ({
            ...prev,
            members: [newMember, ...prev.members],
            notifications: [{
                id: Date.now(),
                type: 'MEMBER',
                title: 'Nouveau Membre',
                desc: `${newMember.name} a été ajouté.`,
                time: 'À l\'instant',
                status: 'info'
            }, ...prev.notifications]
        }));
    };

    const updateMember = (id: string, updates: Partial<Customer>) => {
        setData(prev => ({
            ...prev,
            members: prev.members.map(m => m.id === id ? { ...m, ...updates } : m)
        }));
    };

    const toggleMemberStatus = (id: string) => {
        setData(prev => ({
            ...prev,
            members: prev.members.map(m => {
                if (m.id === id) {
                    const newStatus = m.status === 'active' ? 'inactive' : 'active';
                    return { ...m, status: newStatus as any };
                }
                return m;
            })
        }));
    };

    const addTransaction = (tx: Omit<Transaction, 'id' | 'createdAt'>) => {
        const newTx: Transaction = {
            ...tx,
            id: `TX-${Math.floor(Math.random() * 10000)}`,
            createdAt: new Date().toISOString()
        };
        setData(prev => ({
            ...prev,
            transactions: [newTx, ...prev.transactions]
        }));
    };

    const relancerPayment = (txId: string) => {
        const tx = data.transactions.find(t => t.id === txId);
        if (!tx) return;

        setData(prev => ({
            ...prev,
            notifications: [{
                id: Date.now(),
                type: 'RELANCE',
                title: 'Relance Envoyée',
                desc: `Relance WhatsApp envoyée à ${tx.customerName}.`,
                time: 'À l\'instant',
                status: 'info'
            }, ...prev.notifications]
        }));
    };

    const bulkRelancerPayments = () => {
        const failedTxs = data.transactions.filter(t => t.status === PaymentStatus.FAILED);
        if (failedTxs.length === 0) return;

        setData(prev => ({
            ...prev,
            notifications: [{
                id: Date.now(),
                type: 'RELANCE',
                title: 'Relance Groupée Envoyée',
                desc: `${failedTxs.length} invitations de paiement WhatsApp envoyées avec succès.`,
                time: 'À l\'instant',
                status: 'success'
            }, ...prev.notifications]
        }));
    };

    const updateSettings = (updates: Partial<MerchantData['settings']>) => {
        setData(prev => ({
            ...prev,
            settings: { ...prev.settings, ...updates }
        }));
    };

    const toggleSubscriptionStatus = (id: string) => {
        setData(prev => ({
            ...prev,
            subscriptions: prev.subscriptions.map(s => {
                if (s.id === id) {
                    const newStatus = s.status === 'active' ? 'paused' : 'active';
                    return { ...s, status: newStatus as any };
                }
                return s;
            })
        }));
    };

    const addSubscription = (sub: Omit<Subscription, 'id' | 'progress' | 'customerCount'>) => {
        const newSub: Subscription = {
            ...sub,
            id: Math.random().toString(36).substring(7),
            progress: 0,
            customerCount: 0
        };
        setData(prev => ({
            ...prev,
            subscriptions: [newSub, ...prev.subscriptions]
        }));
    };

    const updateSubscription = async (id: string, updates: Partial<Subscription>) => {
        try {
            const res = await fetch(`/api/subscriptions/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updates)
            });
            if (res.ok) {
                const updated = await res.json();
                setData(prev => ({
                    ...prev,
                    subscriptions: prev.subscriptions.map(s => s.id === id ? updated : s)
                }));
            } else {
                // local fallback if endpoint not fully ready
                setData(prev => ({
                    ...prev,
                    subscriptions: prev.subscriptions.map(s => s.id === id ? { ...s, ...updates } : s)
                }));
            }
        } catch (error) {
            console.error(error);
            // local fallback
            setData(prev => ({
                ...prev,
                subscriptions: prev.subscriptions.map(s => s.id === id ? { ...s, ...updates } : s)
            }));
        }
    };

    return {
        ...data,
        addMember,
        updateMember,
        toggleMemberStatus,
        addTransaction,
        relancerPayment,
        updateSettings,
        addSubscription,
        updateSubscription,
        toggleSubscriptionStatus,
        bulkRelancerPayments
    };
};

'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import { Loader2, Package, Clock, ShieldCheck, Gamepad2, ArrowLeft, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import Footer from '@/components/Footer';
import { useToast } from '@/components/Toast';

type Order = {
    id: number;
    package_id: number | null;
    player_id: string | null;
    amount_paid: number;
    status: string;
    created_at: string;
    payment_method: string | null;
    packages?: {
        amount_label: string;
        price_bdt: number;
        kc_reward: number;
    } | null;
};

export default function Dashboard() {
    const { user, profile, loading, fetchProfile } = useAuth();
    const router = useRouter();
    const { showToast } = useToast();
    const [orders, setOrders] = useState<Order[]>([]);
    const [isLoadingOrders, setIsLoadingOrders] = useState(true);

    useEffect(() => {
        if (!loading && !user) {
            router.push('/');
        }
    }, [user, loading, router]);

    const fetchOrders = async () => {
        if (!user) return;
        const { data } = await supabase
            .from('orders')
            .select(`
                *,
                packages (
                    amount_label,
                    price_bdt,
                    kc_reward
                )
            `)
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });

        if (data) setOrders(data as any);
        setIsLoadingOrders(false);
    };

    useEffect(() => {
        fetchOrders();
    }, [user]);

    // Real-time subscription for order status changes
    useEffect(() => {
        if (!user) return;

        const channel = supabase
            .channel('user_orders')
            .on('postgres_changes', {
                event: 'UPDATE',
                schema: 'public',
                table: 'orders',
                filter: `user_id=eq.${user.id}`,
            }, (payload) => {
                const updated = payload.new as any;
                // Update local state immediately
                setOrders(prev => prev.map(o => o.id === updated.id ? { ...o, status: updated.status } : o));

                if (updated.status === 'Completed') {
                    showToast("Payment Verified!", "kc", "KC has been added to your balance");
                    // Refresh profile to get updated KC balance
                    fetchProfile(user.id);
                } else if (updated.status === 'Cancelled') {
                    showToast("Order cancelled", "error", "Contact support if this is a mistake");
                }
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, [user]);

    if (loading || !user) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#050505] text-white">
                <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
            </div>
        );
    }

    const totalSpent = orders.reduce((acc, order) => acc + (order.amount_paid || 0), 0);
    const pendingOrders = orders.filter(o => o.status === 'Pending').length;
    const completedOrders = orders.filter(o => o.status === 'Completed').length;

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'Pending':
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-yellow-500/20 text-yellow-300">
                        <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-pulse" />
                        Verifying Payment
                    </span>
                );
            case 'Completed':
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-green-500/20 text-green-300">
                        <CheckCircle2 className="w-3 h-3" />
                        Completed
                    </span>
                );
            case 'Cancelled':
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-red-500/20 text-red-300">
                        Cancelled
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-zinc-500/20 text-zinc-300">
                        {status}
                    </span>
                );
        }
    };

    return (
        <div className="min-h-screen bg-[#050505] text-white pt-48 pb-20 px-4 md:px-8 bg-grid-white/[0.02]">
            {/* Gradient Background */}
            <div className="fixed inset-0 pointer-events-none">
                <div className="absolute top-[-20%] right-[-10%] w-[600px] h-[600px] bg-purple-900/20 rounded-full blur-[120px]" />
                <div className="absolute bottom-[-20%] left-[-10%] w-[600px] h-[600px] bg-blue-900/10 rounded-full blur-[120px]" />
            </div>

            <div className="max-w-6xl mx-auto relative z-10 min-h-[60vh]">
                {/* Header */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12 border-b border-white/10 pb-8 relative">
                    <div className="absolute top-[-80px] left-0 md:left-[-20px]">
                        <Link href="/" className="p-3 rounded-full bg-white/5 hover:bg-white/10 transition-colors flex items-center justify-center border border-white/5">
                            <ArrowLeft className="w-6 h-6 text-white/70" />
                        </Link>
                    </div>

                    <div className="flex items-center gap-4 mt-8 md:mt-0">
                        <div>
                            <h1 className="text-3xl md:text-4xl font-black tracking-tight mb-1">
                                Player <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-purple-600">Dashboard</span>
                            </h1>
                            <p className="text-zinc-400 font-medium">Welcome back, {profile?.full_name || 'Gamer'}</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-6 bg-white/5 p-4 rounded-2xl border border-white/10">
                        <div className="text-right">
                            <p className="text-[10px] font-bold tracking-widest text-zinc-500 mb-1 uppercase">KROSE Balance</p>
                            <div className="text-3xl font-black" style={{ color: "var(--color-gold)" }}>
                                {profile?.kc_balance?.toLocaleString() || 0} KC
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-20">
                    {/* Stats Column */}
                    <div className="space-y-4 md:space-y-6">
                        <div className="p-6 rounded-3xl bg-[#1a0b2e]/50 border border-purple-500/20 backdrop-blur-xl relative overflow-hidden group">
                            <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                            <div className="relative z-10">
                                <div className="flex items-center gap-3 text-purple-400 mb-2">
                                    <Package className="w-5 h-5" />
                                    <span className="text-xs font-bold tracking-widest">TOTAL ORDERS</span>
                                </div>
                                <div className="text-4xl font-black text-white">{orders.length}</div>
                            </div>
                        </div>

                        <div className="p-6 rounded-3xl bg-yellow-900/10 border border-yellow-500/20 backdrop-blur-xl relative overflow-hidden group">
                            <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                            <div className="relative z-10">
                                <div className="flex items-center gap-3 text-yellow-400 mb-2">
                                    <Clock className="w-5 h-5" />
                                    <span className="text-xs font-bold tracking-widest">PENDING</span>
                                </div>
                                <div className="text-4xl font-black text-white">{pendingOrders}</div>
                            </div>
                        </div>

                        <div className="p-6 rounded-3xl bg-emerald-900/10 border border-emerald-500/20 backdrop-blur-xl relative overflow-hidden group">
                            <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                            <div className="relative z-10">
                                <div className="flex items-center gap-3 text-emerald-400 mb-2">
                                    <ShieldCheck className="w-5 h-5" />
                                    <span className="text-xs font-bold tracking-widest">LIFETIME SPENT</span>
                                </div>
                                <div className="text-4xl font-black text-white">৳{totalSpent.toLocaleString()}</div>
                            </div>
                        </div>
                    </div>

                    {/* Order History Column */}
                    <div className="lg:col-span-2">
                        <div className="rounded-3xl bg-white/5 border border-white/10 overflow-hidden backdrop-blur-sm">
                            <div className="p-6 border-b border-white/10 flex items-center justify-between">
                                <h2 className="text-xl font-bold flex items-center gap-2">
                                    <Gamepad2 className="w-5 h-5 text-purple-500" />
                                    Recent Activity
                                </h2>
                                <span className="text-xs text-zinc-500">{completedOrders} completed</span>
                            </div>

                            {isLoadingOrders ? (
                                <div className="p-10 flex justify-center">
                                    <Loader2 className="w-8 h-8 animate-spin text-zinc-500" />
                                </div>
                            ) : orders.length === 0 ? (
                                <div className="p-10 text-center text-zinc-500">
                                    No orders found. Go start your journey!
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left">
                                        <thead className="bg-white/5 text-zinc-400 text-xs uppercase tracking-wider">
                                            <tr>
                                                <th className="p-4 font-bold">Package</th>
                                                <th className="p-4 font-bold hidden md:table-cell">Player ID</th>
                                                <th className="p-4 font-bold">Amount</th>
                                                <th className="p-4 font-bold">Status</th>
                                                <th className="p-4 font-bold hidden md:table-cell">Date</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-white/5">
                                            {orders.map((order) => (
                                                <tr key={order.id} className="hover:bg-white/5 transition-colors">
                                                    <td className="p-4">
                                                        <div className="font-bold text-white">
                                                            {order.packages?.amount_label || (order.payment_method === 'KC_EXCHANGE' ? 'Reward Claim' : 'Package')}
                                                        </div>
                                                        {order.packages?.kc_reward && (
                                                            <div className="text-xs text-purple-400">+{order.packages.kc_reward} KC</div>
                                                        )}
                                                    </td>
                                                    <td className="p-4 font-mono text-sm text-zinc-300 hidden md:table-cell">
                                                        {order.player_id || '-'}
                                                    </td>
                                                    <td className="p-4 font-bold text-white">
                                                        {order.amount_paid > 0 ? `৳${order.amount_paid}` : 'KC'}
                                                    </td>
                                                    <td className="p-4">
                                                        {getStatusBadge(order.status)}
                                                    </td>
                                                    <td className="p-4 text-sm text-zinc-500 hidden md:table-cell">
                                                        {new Date(order.created_at).toLocaleDateString()}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <Footer />
        </div>
    );
}

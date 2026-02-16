"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";
import { X, CreditCard, Loader2, Check, Copy, CheckCheck, Zap } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";

interface CheckoutModalProps {
    gameTitle: string;
    onClose: () => void;
}

type Step = "packages" | "player-id" | "payment" | "processing" | "success";

interface Package {
    id: number;
    amount_label: string;
    price_bdt: number;
    kc_reward: number;
    category: string;
    is_active: boolean;
}

// Payment account numbers
const PAYMENT_ACCOUNTS = {
    bKash: "01792633174",
    Nagad: "01792633174",
};

export default function CheckoutModal({ gameTitle, onClose }: CheckoutModalProps) {
    const { user } = useAuth();
    const [step, setStep] = useState<Step>("packages");
    const [packages, setPackages] = useState<Package[]>([]);
    const [selectedPackage, setSelectedPackage] = useState<Package | null>(null);
    const [playerId, setPlayerId] = useState("");
    const [paymentMethod, setPaymentMethod] = useState<"bKash" | "Nagad" | null>(null);
    const [transactionId, setTransactionId] = useState("");
    const [loading, setLoading] = useState(true);
    const [copied, setCopied] = useState(false);
    const [trxError, setTrxError] = useState("");

    useEffect(() => {
        const fetchPackages = async () => {
            const { data } = await supabase
                .from('packages')
                .select('*')
                .eq('is_active', true)
                .order('price_bdt', { ascending: true });
            if (data) setPackages(data);
            setLoading(false);
        };
        fetchPackages();
    }, []);

    const handleCopyNumber = async () => {
        if (!paymentMethod) return;
        try {
            await navigator.clipboard.writeText(PAYMENT_ACCOUNTS[paymentMethod]);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            // Fallback for HTTP
            const input = document.createElement('input');
            input.value = PAYMENT_ACCOUNTS[paymentMethod];
            document.body.appendChild(input);
            input.select();
            document.execCommand('copy');
            document.body.removeChild(input);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    const validateTrxId = (value: string): boolean => {
        setTrxError("");
        if (value.length < 4) {
            setTrxError("Transaction ID must be at least 4 characters");
            return false;
        }
        if (!/^[A-Za-z0-9]+$/.test(value)) {
            setTrxError("Only letters and numbers allowed");
            return false;
        }
        return true;
    };

    const handlePaymentSubmit = async () => {
        if (!selectedPackage || !paymentMethod) return;
        if (!validateTrxId(transactionId)) return;

        setStep("processing");

        const { error } = await supabase.from('orders').insert({
            user_id: user?.id || null,
            package_id: selectedPackage.id,
            player_id: playerId,
            payment_method: paymentMethod,
            transaction_id: transactionId,
            status: 'Pending'
        });

        if (error) {
            alert("Error creating order: " + error.message);
            setStep("payment");
            return;
        }

        setTimeout(() => setStep("success"), 2000);
    };

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
        >
            <motion.div
                layoutId={`checkout-${gameTitle}`}
                className="relative w-full max-w-2xl bg-[#1a0b2e]/90 border border-purple-500/30 rounded-3xl overflow-hidden shadow-[0_0_50px_rgba(168,85,247,0.2)] backdrop-blur-xl max-h-[90vh] overflow-y-auto"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
            >
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-white/10">
                    <div>
                        <h2 className="text-2xl font-black text-white tracking-tight">{gameTitle} Top-Up</h2>
                        <p className="text-sm text-zinc-400">Secure Instant Delivery</p>
                    </div>
                    <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10 transition-colors text-white/60 hover:text-white">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                {/* Progress Bar */}
                <div className="h-1 bg-white/5">
                    <motion.div
                        className="h-full bg-gradient-to-r from-purple-500 to-purple-400"
                        animate={{
                            width: step === "packages" ? "25%" : step === "player-id" ? "50%" : step === "payment" ? "75%" : "100%"
                        }}
                        transition={{ duration: 0.3 }}
                    />
                </div>

                {/* Content */}
                <div className="p-6 md:p-8 min-h-[400px]">
                    <AnimatePresence mode="wait">

                        {/* STEP 1: PACKAGES */}
                        {step === "packages" && (
                            <motion.div key="packages" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
                                <h3 className="text-lg font-bold text-white mb-4">Select Package</h3>
                                {loading ? (
                                    <div className="flex justify-center py-20"><Loader2 className="animate-spin text-purple-500" /></div>
                                ) : (
                                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
                                        {packages.map((pkg) => (
                                            <button
                                                key={pkg.id}
                                                onClick={() => { setSelectedPackage(pkg); setStep("player-id"); }}
                                                className="group relative p-4 rounded-xl border border-white/10 hover:border-purple-500 bg-white/5 hover:bg-purple-500/10 transition-all text-left"
                                            >
                                                <div className="absolute top-2 right-2">
                                                    <span className="text-[9px] font-bold bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded-full flex items-center gap-1">
                                                        <Zap className="w-3 h-3" /> +{pkg.kc_reward} KC
                                                    </span>
                                                </div>
                                                <div className="text-xl font-black text-white mb-1">{pkg.amount_label}</div>
                                                <div className="text-xs text-zinc-400 uppercase tracking-wider mb-3">{pkg.category}</div>
                                                <div className="text-lg font-bold text-purple-400 group-hover:text-purple-300 transform group-hover:scale-110 origin-left transition-transform">
                                                    ৳{pkg.price_bdt}
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </motion.div>
                        )}

                        {/* STEP 2: PLAYER ID */}
                        {step === "player-id" && (
                            <motion.div key="player-id" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-8 py-4">
                                <div className="text-center space-y-2">
                                    <h3 className="text-2xl font-bold text-white">Enter Player ID</h3>
                                    <p className="text-zinc-400">Please verify your ID carefully before proceeding.</p>
                                </div>
                                <div className="relative max-w-md mx-auto">
                                    <input
                                        type="text"
                                        value={playerId}
                                        onChange={(e) => setPlayerId(e.target.value)}
                                        placeholder="e.g. 123456789"
                                        className="w-full bg-black/40 border border-purple-500/50 rounded-2xl px-6 py-4 text-2xl font-mono text-center text-white focus:outline-none focus:border-purple-500 focus:shadow-[0_0_20px_rgba(168,85,247,0.3)] transition-all placeholder:text-white/20"
                                    />
                                </div>
                                <div className="flex justify-center gap-4">
                                    <button onClick={() => setStep("packages")} className="px-6 py-3 rounded-full text-zinc-400 hover:text-white hover:bg-white/10 transition-colors">
                                        Back
                                    </button>
                                    <button
                                        disabled={!playerId}
                                        onClick={() => setStep("payment")}
                                        className="px-10 py-3 rounded-full bg-purple-600 hover:bg-purple-500 text-white font-bold disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-[0_0_20px_rgba(168,85,247,0.4)]"
                                    >
                                        Confirm ID
                                    </button>
                                </div>
                            </motion.div>
                        )}

                        {/* STEP 3: PAYMENT */}
                        {step === "payment" && (
                            <motion.div key="payment" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
                                {!paymentMethod ? (
                                    <div className="space-y-6">
                                        <h3 className="text-xl font-bold text-white text-center">Select Payment Method</h3>
                                        <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
                                            <button
                                                onClick={() => setPaymentMethod("bKash")}
                                                className="p-6 rounded-2xl border border-white/10 bg-[#e2136e]/10 hover:bg-[#e2136e]/20 hover:border-[#e2136e] transition-all flex flex-col items-center gap-3 group"
                                            >
                                                <div className="w-12 h-12 rounded-full bg-[#e2136e] flex items-center justify-center text-white font-bold text-xl">b</div>
                                                <span className="font-bold text-white group-hover:text-[#e2136e] transition-colors">bKash</span>
                                            </button>
                                            <button
                                                onClick={() => setPaymentMethod("Nagad")}
                                                className="p-6 rounded-2xl border border-white/10 bg-[#ec1c24]/10 hover:bg-[#ec1c24]/20 hover:border-[#ec1c24] transition-all flex flex-col items-center gap-3 group"
                                            >
                                                <div className="w-12 h-12 rounded-full bg-[#ec1c24] flex items-center justify-center text-white font-bold text-xl">N</div>
                                                <span className="font-bold text-white group-hover:text-[#ec1c24] transition-colors">Nagad</span>
                                            </button>
                                        </div>
                                        <div className="flex justify-center">
                                            <button onClick={() => setStep("player-id")} className="px-6 py-3 rounded-full text-zinc-400 hover:text-white hover:bg-white/10 transition-colors">
                                                Back
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-6 max-w-md mx-auto">
                                        {/* Payment Instructions */}
                                        <div className="bg-white/5 p-6 rounded-2xl border border-white/10 space-y-5">
                                            <h4 className="text-sm font-bold text-white text-center uppercase tracking-widest">Payment Instructions</h4>

                                            {/* Step-by-step guide */}
                                            <div className="space-y-3">
                                                <div className="flex items-start gap-3">
                                                    <div className="w-6 h-6 rounded-full bg-purple-500/20 text-purple-400 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">1</div>
                                                    <p className="text-sm text-zinc-300">
                                                        Open your <span className={`font-bold ${paymentMethod === 'bKash' ? 'text-[#e2136e]' : 'text-[#ec1c24]'}`}>{paymentMethod}</span> app and select <strong className="text-white">"Send Money"</strong>
                                                    </p>
                                                </div>
                                                <div className="flex items-start gap-3">
                                                    <div className="w-6 h-6 rounded-full bg-purple-500/20 text-purple-400 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">2</div>
                                                    <div className="text-sm text-zinc-300">
                                                        <p>Send exactly <strong className="text-white text-lg">৳{selectedPackage?.price_bdt}</strong> to:</p>
                                                        <div className="flex items-center gap-2 mt-2 bg-black/30 rounded-xl p-3 border border-white/10">
                                                            <span className="font-mono text-lg text-white flex-1 tracking-wider">{PAYMENT_ACCOUNTS[paymentMethod]}</span>
                                                            <button
                                                                onClick={handleCopyNumber}
                                                                className={`p-2 rounded-lg transition-all ${copied ? 'bg-green-500/20 text-green-400' : 'bg-white/10 text-white hover:bg-white/20'}`}
                                                            >
                                                                {copied ? <CheckCheck className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                                                            </button>
                                                        </div>
                                                        {copied && <p className="text-green-400 text-xs mt-1 font-bold">Number copied!</p>}
                                                    </div>
                                                </div>
                                                <div className="flex items-start gap-3">
                                                    <div className="w-6 h-6 rounded-full bg-purple-500/20 text-purple-400 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">3</div>
                                                    <p className="text-sm text-zinc-300">After sending, copy the <strong className="text-white">Transaction ID (TrxID)</strong> from the confirmation SMS and paste it below.</p>
                                                </div>
                                            </div>

                                            <div className="border-t border-white/10 pt-4">
                                                <div className="flex justify-between items-center text-sm text-zinc-400 mb-3">
                                                    <span>You Earn</span>
                                                    <span className="text-purple-400 font-bold flex items-center gap-1">
                                                        <Zap className="w-3 h-3" /> +{selectedPackage?.kc_reward} KC
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Transaction ID Input */}
                                            <div>
                                                <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2 block">Transaction ID (TrxID)</label>
                                                <input
                                                    type="text"
                                                    value={transactionId}
                                                    onChange={(e) => {
                                                        setTransactionId(e.target.value);
                                                        if (trxError) setTrxError("");
                                                    }}
                                                    placeholder="e.g. TXN4A7B2K9"
                                                    className={`w-full bg-black/20 border rounded-xl px-4 py-3 text-white font-mono focus:outline-none transition-colors ${trxError ? 'border-red-500/50 focus:border-red-500' : 'border-white/10 focus:border-purple-500'}`}
                                                />
                                                {trxError && <p className="text-red-400 text-xs mt-1">{trxError}</p>}
                                            </div>
                                        </div>

                                        <div className="flex justify-center gap-4">
                                            <button onClick={() => { setPaymentMethod(null); setCopied(false); setTrxError(""); }} className="px-6 py-3 rounded-full text-zinc-400 hover:text-white hover:bg-white/10 transition-colors">
                                                Change Method
                                            </button>
                                            <button
                                                disabled={!transactionId}
                                                onClick={handlePaymentSubmit}
                                                className="px-10 py-3 rounded-full bg-green-600 hover:bg-green-500 text-white font-bold disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-[0_0_20px_rgba(34,197,94,0.3)] flex items-center gap-2"
                                            >
                                                <CreditCard className="w-4 h-4" />
                                                Submit Order
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </motion.div>
                        )}

                        {/* STEP 4: PROCESSING */}
                        {step === "processing" && (
                            <motion.div key="processing" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center justify-center py-10 space-y-6">
                                <div className="relative">
                                    <div className="w-20 h-20 rounded-full border-4 border-purple-500/20 border-t-purple-500 animate-spin" />
                                    <div className="absolute inset-0 flex items-center justify-center">
                                        <Loader2 className="w-8 h-8 text-purple-500 animate-pulse" />
                                    </div>
                                </div>
                                <div className="text-center">
                                    <h3 className="text-xl font-bold text-white mb-1">Submitting Order</h3>
                                    <p className="text-zinc-400">Please wait...</p>
                                </div>
                            </motion.div>
                        )}

                        {/* STEP 5: SUCCESS */}
                        {step === "success" && (
                            <motion.div key="success" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center justify-center py-10 space-y-6">
                                <div className="w-24 h-24 rounded-full bg-green-500/20 flex items-center justify-center border border-green-500 text-green-400 shadow-[0_0_30px_rgba(34,197,94,0.4)]">
                                    <Check className="w-12 h-12" strokeWidth={3} />
                                </div>
                                <div className="text-center space-y-3">
                                    <h3 className="text-3xl font-black text-white">Order Submitted!</h3>
                                    <p className="text-zinc-400">Your payment is being verified by the admin.</p>
                                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-yellow-500/10 border border-yellow-500/20 rounded-full text-yellow-400 text-sm font-bold">
                                        <div className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
                                        Verifying Payment
                                    </div>
                                    <p className="text-xs text-zinc-500 max-w-xs mx-auto">
                                        You'll earn <span className="text-purple-400 font-bold">+{selectedPackage?.kc_reward} KC</span> once approved. Check your Dashboard for status updates.
                                    </p>
                                </div>
                                <div className="pt-4">
                                    <button onClick={onClose} className="px-8 py-3 rounded-full bg-white text-black font-bold hover:bg-zinc-200 transition-colors">
                                        Done
                                    </button>
                                </div>
                            </motion.div>
                        )}

                    </AnimatePresence>
                </div>
            </motion.div>
        </motion.div>
    );
}

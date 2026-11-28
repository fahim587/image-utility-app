import React, { useState, useEffect, useCallback } from 'react';
import { QRCodeSVG } from "qrcode.react";
import axios from 'axios';
import DOMPurify from 'dompurify';
import { Helmet } from 'react-helmet-async';
import {
    Mail, RefreshCw, Copy, Inbox, Clock,
    Check, ArrowLeft, HelpCircle, ChevronDown, ShieldCheck,Zap
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import RelatedTools from '../../components/RelatedTools';

const BASE_URL = "/mail-api";
const STORAGE_KEY = "googiz_temp_mail_session";
const TempEmailQRCode = ({ email }) => {
    if (!email) return null;

    return (
        <div className="w-full md:w-auto flex flex-col sm:flex-row items-center gap-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/50 p-3">
            <div className="shrink-0 rounded-xl bg-white p-2 shadow-sm">
                <QRCodeSVG
                    value={email}
                    size={112}
                    level="H"
                    includeMargin={true}
                    bgColor="#ffffff"
                    fgColor="#0f172a"
                />
            </div>
            <div className="min-w-0 text-center sm:text-left">
                <h3 className="text-sm font-bold text-slate-800 dark:text-white">
                    Scan with Your Phone
                </h3>
                <p className="mt-1 max-w-[190px] text-xs leading-5 text-slate-500 dark:text-slate-400">
                    Scan this code to read your temporary email address on another device.
                </p>
                <p className="mt-2 max-w-[190px] break-all text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    {email}
                </p>
            </div>
        </div>
    );
};

const TempEmail = () => {
    const [address, setAddress] = useState("");
    const [messages, setMessages] = useState([]);
    const [token, setToken] = useState("");
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [copied, setCopied] = useState(false);
    const [selectedMsg, setSelectedMsg] = useState(null);
    const [msgLoading, setMsgLoading] = useState(false);
    const [isHelpOpen, setIsHelpOpen] = useState(false);


    const saveSession = (nextAddress, nextToken) => {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({ address: nextAddress, token: nextToken })
        );
    };

    const generateEmail = useCallback(async (forceNew = false) => {
        setErrorMsg("");

        if (!forceNew) {
            const savedRaw = localStorage.getItem(STORAGE_KEY);
            if (savedRaw) {
                try {
                    const saved = JSON.parse(savedRaw);
                    if (saved?.address && saved?.token) {
                        setAddress(saved.address);
                        setToken(saved.token);
                        return;
                    }
                } catch {
                    localStorage.removeItem(STORAGE_KEY);
                }
            }
        }

        setLoading(true);
        try {
            let domain = sessionStorage.getItem("mail_domain");
            if (!domain) {
                const domainRes = await axios.get(`${BASE_URL}/domains`);
                domain = domainRes.data["hydra:member"]?.[0]?.domain;
                if (!domain) throw new Error("No mail domain available");
                sessionStorage.setItem("mail_domain", domain);
            }

            const username = `user_${Math.random().toString(36).substring(2, 9)}`;
            const password = `pwd_${Math.random().toString(36).substring(2, 12)}`;
            const email = `${username}@${domain}`;

            await axios.post(`${BASE_URL}/accounts`, { address: email, password });
            const tokenRes = await axios.post(`${BASE_URL}/token`, { address: email, password });

            setAddress(email);
            setToken(tokenRes.data.token);
            setMessages([]);
            setSelectedMsg(null);
            saveSession(email, tokenRes.data.token);
        } catch (error) {
            console.error("Error generating email:", error);
            if (error?.response?.status === 429) {
                setErrorMsg("Too many requests right now. Please wait 20–30 seconds and click Refresh.");
            } else {
                setErrorMsg("Could not generate a temporary email right now. Please try again.");
            }
        } finally {
            setLoading(false);
        }
    }, []);

    const fetchMessages = useCallback(async () => {
        if (!token || selectedMsg) return;
        try {
            const res = await axios.get(`${BASE_URL}/messages`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setMessages(res.data["hydra:member"] || []);
        } catch (error) {
            console.error("Error fetching messages:", error);
        }
    }, [token, selectedMsg]);

    useEffect(() => {
        generateEmail(false);
    }, [generateEmail]);

    useEffect(() => {
        if (!token) return;
        fetchMessages();
        const interval = setInterval(fetchMessages, 12000);
        return () => clearInterval(interval);
    }, [token, fetchMessages]);

    const copyToClipboard = () => {
        if (!address) return;
        navigator.clipboard.writeText(address);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const openMessage = async (msgId) => {
        setMsgLoading(true);
        try {
            const res = await axios.get(`${BASE_URL}/messages/${msgId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setSelectedMsg(res.data);
        } catch (error) {
            console.error("Error opening message:", error);
        } finally {
            setMsgLoading(false);
        }
    };

    const sanitizedBody = selectedMsg
        ? DOMPurify.sanitize(
            `<style>img{max-width:100%!important;height:auto!important;border-radius:12px;}table{width:100%!important;table-layout:fixed!important;}</style>${selectedMsg.html || selectedMsg.text || ""}`
        )
        : "";

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-[#020617] p-4 md:p-6 pt-28 transition-colors">
            <Helmet>
                <title>Temp Mail - Free Disposable Temporary Email Generator | GOOGIZ</title>
                <meta
                    name="description"
                    content="Create an instant free temporary email address online. Receive verification codes and emails in a live disposable inbox without exposing your real email."
                />
            </Helmet>

            <div className="max-w-5xl mx-auto">
                <header className="text-center mb-8">
                    <h1 className="text-4xl md:text-5xl font-black text-emerald-500 dark:text-white mb-3 tracking-tight">
                        Temp<span className="text-emerald-500">Mail.</span>
                    </h1>
                    <p className="max-w-md mx-auto text-slate-500 dark:text-slate-400 text-sm font-medium leading-relaxed">
                        Protect your privacy and keep your real inbox clean from spam using our fast temporary email service.
                    </p>
                </header>

                {/* How to Use Dropdown */}
                <div className="mb-6">
                    <button
                        type="button"
                        onClick={() => setIsHelpOpen(!isHelpOpen)}
                        className="w-full flex items-center justify-between bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-sm hover:border-emerald-500/50 transition-all"
                    >
                        <div className="flex items-center gap-3">
                            <HelpCircle size={20} className="text-emerald-500" />
                            <span className="font-bold text-slate-700 dark:text-slate-200 text-sm uppercase tracking-tight">
                                How to use this tool?
                            </span>
                        </div>
                        <motion.div animate={{ rotate: isHelpOpen ? 180 : 0 }}>
                            <ChevronDown size={20} className="text-slate-400" />
                        </motion.div>
                    </button>
                    <AnimatePresence>
                        {isHelpOpen && (
                            <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                className="overflow-hidden"
                            >
                                <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                                    <div className="p-4 bg-emerald-50 dark:bg-emerald-500/5 rounded-xl border border-emerald-100 dark:border-emerald-900/30">
                                        <span className="text-emerald-600 block mb-1">Step 1</span>
                                        Copy the disposable email address generated for your session.
                                    </div>
                                    <div className="p-4 bg-emerald-50 dark:bg-emerald-500/5 rounded-xl border border-emerald-100 dark:border-emerald-900/30">
                                        <span className="text-emerald-600 block mb-1">Step 2</span>
                                        Use it for sign-ups, trials, or quick email verifications.
                                    </div>
                                    <div className="p-4 bg-emerald-50 dark:bg-emerald-500/5 rounded-xl border border-emerald-100 dark:border-emerald-900/30">
                                        <span className="text-emerald-600 block mb-1">Step 3</span>
                                        Read incoming messages right here in the Live Inbox below.
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Email Display Card */}
                <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-6 md:p-8 shadow-2xl shadow-emerald-500/5 border border-slate-100 dark:border-slate-800 mb-8">
                    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_auto] items-center gap-5">
                        <div className="w-full min-w-0">
                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-3 block ml-1">
                                Current Session Email
                            </label>
                            <div className="relative group min-w-0">
                                <input
                                    readOnly
                                    value={loading ? "Generating..." : address}
                                    title={address}
                                    className="w-full min-w-0 bg-slate-50 dark:bg-slate-950 border-2 border-slate-100 dark:border-slate-800 rounded-2xl py-4 pl-4 pr-16 md:pl-5 text-sm md:text-base lg:text-lg font-mono font-bold text-slate-700 dark:text-emerald-400/90 focus:outline-none focus:border-emerald-500/50 transition-all"
                                />
                                <button
                                    type="button"
                                    onClick={copyToClipboard}
                                    aria-label="Copy temporary email address"
                                    className="absolute right-2 top-1/2 -translate-y-1/2 bg-emerald-500 text-white p-3 rounded-xl hover:scale-105 active:scale-95 shadow-lg shadow-emerald-500/20 transition-all"
                                >
                                    {copied ? <Check size={18} /> : <Copy size={18} />}
                                </button>
                            </div>
                            <div className="mt-4">
                                <button
                                    type="button"
                                    onClick={() => generateEmail(true)}
                                    disabled={loading}
                                    className="w-full sm:w-auto flex items-center justify-center gap-2 bg-slate-900 dark:bg-emerald-500 text-white px-8 py-4 rounded-2xl font-black text-sm uppercase tracking-widest hover:opacity-90 disabled:opacity-60 transition-all shadow-xl shadow-emerald-500/10"
                                >
                                    <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> New Email
                                </button>
                            </div>
                        </div>
                        <div className="w-full lg:w-auto lg:justify-self-end">
                            <TempEmailQRCode email={address} />
                        </div>
                    </div>

                    {errorMsg && (
                        <p className="mt-4 text-xs font-bold text-amber-600 dark:text-amber-400">
                            {errorMsg}
                        </p>
                    )}
                </div>

                {/* Inbox Area */}
                <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl shadow-emerald-500/5 border border-slate-100 dark:border-slate-800 overflow-hidden min-h-96 mb-12">
                    <div className="p-6 border-b border-slate-50 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-emerald-500/5">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center text-white shadow-lg shadow-emerald-500/20">
                                <Inbox size={20} />
                            </div>
                            <h2 className="font-black text-slate-900 dark:text-white uppercase tracking-wider text-sm">
                                Live Inbox
                            </h2>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                Active
                            </span>
                        </div>
                    </div>

                    <div className="relative">
                        <AnimatePresence mode="wait">
                            {selectedMsg ? (
                                <motion.div
                                    key="detail"
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: -20 }}
                                    className="p-6 md:p-8 w-full overflow-hidden"
                                >
                                    <button
                                        type="button"
                                        onClick={() => setSelectedMsg(null)}
                                        className="flex items-center gap-2 text-slate-400 hover:text-emerald-500 font-bold text-xs uppercase tracking-widest mb-8 transition-colors"
                                    >
                                        <ArrowLeft size={16} /> Back
                                    </button>
                                    <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-6 leading-tight break-words">
                                        {selectedMsg.subject}
                                    </h3>
                                    <div
                                        className="prose dark:prose-invert max-w-none text-slate-600 dark:text-slate-400 bg-emerald-50/20 dark:bg-emerald-950/10 p-4 md:p-6 rounded-3xl border border-emerald-100 dark:border-emerald-900/30 overflow-x-auto"
                                        style={{ wordBreak: 'break-word' }}
                                        dangerouslySetInnerHTML={{ __html: sanitizedBody }}
                                    />
                                </motion.div>
                            ) : (
                                <motion.div
                                    key="list"
                                    className="divide-y divide-slate-50 dark:divide-slate-800"
                                >
                                    {messages.length === 0 ? (
                                        <div className="p-24 text-center">
                                            <div className="w-20 h-20 bg-emerald-50 dark:bg-emerald-500/5 rounded-full flex items-center justify-center mx-auto mb-6 text-emerald-200 dark:text-emerald-900/30">
                                                <Clock size={40} />
                                            </div>
                                            <p className="text-slate-400 font-bold text-xs uppercase tracking-[0.2em]">
                                                Listening for incoming signals...
                                            </p>
                                        </div>
                                    ) : (
                                        messages.map((msg) => (
                                            <div
                                                key={msg.id}
                                                onClick={() => openMessage(msg.id)}
                                                className="p-6 hover:bg-emerald-50/50 dark:hover:bg-emerald-500/5 cursor-pointer transition-all flex items-start gap-4 group"
                                            >
                                                <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 shrink-0 flex items-center justify-center text-slate-400 group-hover:bg-emerald-500 group-hover:text-white transition-all">
                                                    <Mail size={18} />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex justify-between items-center mb-1">
                                                        <span className="font-black text-xs uppercase tracking-tighter text-slate-400 group-hover:text-emerald-500 transition-colors">
                                                            {msg.from?.address?.split('@')[0] || "Sender"}
                                                        </span>
                                                        <span className="text-[10px] font-bold text-slate-400">
                                                            {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                        </span>
                                                    </div>
                                                    <p className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-1 line-clamp-1">
                                                        {msg.subject}
                                                    </p>
                                                    <p className="text-xs text-slate-500 line-clamp-1">
                                                        {msg.intro}
                                                    </p>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {msgLoading && (
                            <div className="absolute inset-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm flex items-center justify-center z-10">
                                <RefreshCw className="animate-spin text-emerald-500" size={32} />
                            </div>
                        )}
                    </div>
                </div>


             
{/* SEO Content & FAQ Section */}
<section className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-6 md:p-10 border border-slate-100 dark:border-slate-800 shadow-xl shadow-slate-200/20 dark:shadow-none mb-12 space-y-9">

    {/* Header & Introduction */}
    <div className="space-y-4 border-b border-slate-100 dark:border-slate-800 pb-7">

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-bold text-[11px] uppercase tracking-wider">
            <ShieldCheck size={15} />
            A Simple Guide to Online Privacy
        </div>

        <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Why Use a Disposable Temporary Email?
        </h2>

        <p className="text-sm md:text-base text-slate-600 dark:text-slate-400 leading-7">
            Not every website needs to know your personal email address. Whether you're trying out a new service, downloading a resource, or signing up for a website, sharing your main inbox can sometimes lead to unwanted newsletters and promotional messages. A temporary email gives you another option. It lets you receive emails for short-term activities without exposing your everyday email address.
        </p>

        <p className="text-sm md:text-base text-slate-600 dark:text-slate-400 leading-7">
            It's a convenient way to keep things separate, reduce unnecessary emails, and maintain a little more control over your online privacy.
        </p>
    </div>

    {/* Main Benefits */}
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

        <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950/50 border border-slate-100 dark:border-slate-800 hover:border-emerald-200 dark:hover:border-emerald-500/30 transition-colors">
            <div className="w-10 h-10 flex items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 mb-4">
                <Zap size={19} />
            </div>

            <h3 className="font-bold text-slate-800 dark:text-white text-sm mb-2">
                Quick and Easy to Use
            </h3>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-6">
                Get a temporary email address in seconds. No lengthy sign-up process or personal details are needed.
            </p>
        </div>

        <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950/50 border border-slate-100 dark:border-slate-800 hover:border-emerald-200 dark:hover:border-emerald-500/30 transition-colors">
            <div className="w-10 h-10 flex items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 mb-4">
                <ShieldCheck size={19} />
            </div>

            <h3 className="font-bold text-slate-800 dark:text-white text-sm mb-2">
                Keep Your Main Inbox Clean
            </h3>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-6">
                Use a separate address for one-time registrations and avoid filling your personal inbox with unnecessary emails.
            </p>
        </div>

        <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950/50 border border-slate-100 dark:border-slate-800 hover:border-emerald-200 dark:hover:border-emerald-500/30 transition-colors">
            <div className="w-10 h-10 flex items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 mb-4">
                <RefreshCw size={19} />
            </div>

            <h3 className="font-bold text-slate-800 dark:text-white text-sm mb-2">
                Made for Short-Term Use
            </h3>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-6">
                When you no longer need the address, you can move on without keeping another inbox to manage.
            </p>
        </div>

    </div>

    {/* Frequently Asked Questions */}
    <div className="space-y-5">

        <div className="space-y-2">
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Frequently Asked Questions
            </h3>

            <p className="text-xs text-slate-500 dark:text-slate-400">
                A few things worth knowing before you use a temporary email.
            </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

            {/* FAQ 1 */}
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950/50 border border-slate-100 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-500/30 transition-colors">
                <h4 className="font-bold text-slate-800 dark:text-slate-200 text-sm mb-2">
                    How long can I use a temporary email address?
                </h4>

                <p className="text-xs text-slate-600 dark:text-slate-400 leading-6">
                    It depends on how the service manages temporary inboxes. Some addresses remain available for a limited period, while others stay active until you refresh or replace them. Check your inbox settings if you need to receive another message later.
                </p>
            </div>

            {/* FAQ 2 */}
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950/50 border border-slate-100 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-500/30 transition-colors">
                <h4 className="font-bold text-slate-800 dark:text-slate-200 text-sm mb-2">
                    Is a temporary email suitable for important accounts?
                </h4>

                <p className="text-xs text-slate-600 dark:text-slate-400 leading-6">
                    It's better to avoid using temporary email for banking, work, shopping accounts, or services you rely on regularly. These accounts may require password resets or verification in the future, so your permanent email is a safer choice.
                </p>
            </div>

            {/* FAQ 3 */}
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950/50 border border-slate-100 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-500/30 transition-colors">
                <h4 className="font-bold text-slate-800 dark:text-slate-200 text-sm mb-2">
                    Can I receive OTP codes and verification emails?
                </h4>

                <p className="text-xs text-slate-600 dark:text-slate-400 leading-6">
                    Yes, many temporary email services can receive verification codes, OTPs, and confirmation links. However, some websites block disposable email addresses, so delivery isn't guaranteed on every platform.
                </p>
            </div>

            {/* FAQ 4 */}
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950/50 border border-slate-100 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-500/30 transition-colors">
                <h4 className="font-bold text-slate-800 dark:text-slate-200 text-sm mb-2">
                    Are temporary email inboxes completely private?
                </h4>

                <p className="text-xs text-slate-600 dark:text-slate-400 leading-6">
                    Not necessarily. Privacy depends on how the service stores and protects incoming messages. Some temporary inboxes may be accessible to others, so avoid receiving sensitive documents, personal information, or confidential messages through them.
                </p>
            </div>

        </div>
    </div>

</section>
<footer className="mt-12 pb-6 text-center space-y-2">
    <p className="text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.25em]">
        Disposable Emails • Zero Logs • Privacy First
    </p>
    <p className="text-xs text-slate-400 dark:text-slate-600">
        Powered by Googiz Tools — Keep your real inbox clean and secure.
    </p>
                </footer>
                <RelatedTools categoryId='utility' />
            </div>
        </div>
    );
};

export default TempEmail;

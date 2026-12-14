import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { QRCodeSVG } from "qrcode.react";
import axios from "axios";
import DOMPurify from "dompurify";
import { Helmet } from "react-helmet-async";
import {
    RefreshCw, Copy, Inbox, Check, ArrowLeft, ShieldCheck, Plus,
    AlertCircle, Timer, LoaderCircle, CalendarClock, MailOpen, RotateCw,
    QrCode, ChevronDown, Smartphone, Search, X, Trash2
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import RelatedTools from "../../components/RelatedTools";

const BASE_URL = "https://googiz-temp-mail.fahimuddinn9.workers.dev";
const STORAGE_KEY = "googiz_temp_mail_session";
const SESSION_PROVIDER = "googiz-worker-v1";
const REFRESH_INTERVAL = 12000;

const api = axios.create({
    baseURL: BASE_URL,
    timeout: 20000,
    headers: { "Content-Type": "application/json" }
});

const getAuthHeaders = (token) => ({
    Authorization: `Bearer ${token}`
});

const formatDate = (timestamp) => {
    if (!timestamp) return "Unknown date";
    const date = new Date(Number(timestamp) * 1000);
    if (Number.isNaN(date.getTime())) return "Unknown date";
    return date.toLocaleString([], {
        dateStyle: "medium",
        timeStyle: "short"
    });
};

const extractOtp = (message) => {
    if (!message) return "";

    const source = String(message)
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, " ")
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&#39;|&apos;/gi, "'")
        .replace(/&quot;/gi, '"')
        .replace(/\s+/g, " ");

    const keyword = "(?:otp|one[- ]time password|verification code|security code|login code|passcode|auth(?:entication)? code)";
    const patterns = [
        new RegExp(`${keyword}[^A-Z0-9]{0,35}([0-9]{4,8})`, "i"),
        new RegExp(`([0-9]{4,8})[^A-Z0-9]{0,35}${keyword}`, "i")
    ];

    for (const pattern of patterns) {
        const match = source.match(pattern);
        if (match?.[1]) return match[1];
    }
    return "";
};

const getErrorMessage = (error) => {
    const status = error?.response?.status;

    if (status === 429) return "Too many inbox requests. Please wait a moment and try again.";
    if (status === 401 || status === 403) return "Your inbox session has expired or is invalid. Please create a new email.";
    if (status === 404) return "This inbox or message is no longer available.";
    if (error?.code === "ECONNABORTED") return "The server is taking too long to respond. Please try again.";

    return "Something went wrong. Please check your connection and try again.";
};

const CARD = "rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#12121f] dark:shadow-none";
const BTN = "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50";
const BTN_PRIMARY = `${BTN} bg-violet-700 text-white shadow-sm hover:bg-violet-800 dark:bg-violet-600 dark:hover:bg-violet-700`;
const BTN_SOFT = `${BTN} border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-200 dark:hover:bg-slate-800`;
const H2 = "text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl";
const P = "text-[15px] leading-7 text-slate-600 dark:text-slate-400 sm:text-base";

const AVATARS = [
    "bg-violet-600", "bg-indigo-600", "bg-emerald-600",
    "bg-amber-600", "bg-sky-600", "bg-rose-600"
];

const avatarFor = (value = "") =>
    AVATARS[[...value].reduce((sum, char) => sum + char.charCodeAt(0), 0) % AVATARS.length];

const QR_LOGO = `data:image/svg+xml;utf8,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#6d28d9"/><rect x="11" y="15" width="26" height="18" rx="3" fill="none" stroke="#fff" stroke-width="3"/><path d="m12 17 12 9 12-9" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>'
)}`;

const FAQS = [
    ["What is a temporary / disposable email?", "A disposable email is a short-lived address that needs no registration and no password. You use it for a quick sign-up or verification, read the incoming message online and then let it expire."],
    ["How long does my temporary email last?", "A GOOGIZ temporary inbox is designed to remain available for 24 hours. After expiry, the inbox and its stored messages are eligible for automatic cleanup. The countdown above the inbox always shows the time left."],
    ["Can I receive OTP and verification emails?", "Yes, you can receive supported incoming verification emails and OTP messages. However, some websites block disposable email domains, so delivery is not guaranteed everywhere."],
    ["Do I need to create an account?", "No. No account registration is required to generate a temporary inbox. Your inbox session is saved in your browser so you can return to it on the same device and browser."],
    ["Is this inbox suitable for important accounts?", "No. Avoid using temporary email for banking, work, shopping accounts, password recovery or any service you need to access long-term."],
    ["Can other people read my emails?", "Your inbox uses a session token for access. Keep your browser session and email address private, and do not use temporary email for sensitive information."],
    ["What happens when I click New Email?", "A new temporary email address is generated. Your previous inbox is deleted when possible, and you start with a fresh inbox."],
    ["Does it work on my phone or tablet?", "Yes. The page is fully responsive. You can scan the QR code to display the email address on another device; it does not transfer the inbox session."]
];

const JSON_LD = {
    "@context": "https://schema.org",
    "@graph": [
        {
            "@type": "WebApplication",
            name: "GOOGIZ Temp Mail",
            url: "https://www.googiz.com/temp-email",
            applicationCategory: "UtilitiesApplication",
            operatingSystem: "Any",
            description: "Free disposable temporary email address with a live inbox for verification emails and OTP messages.",
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }
        },
        {
            "@type": "FAQPage",
            mainEntity: FAQS.map(([q, a]) => ({
                "@type": "Question",
                name: q,
                acceptedAnswer: { "@type": "Answer", text: a }
            }))
        }
    ]
};

const TempEmailQRCode = ({ email }) => {
    if (!email) return null;

    return (
        <div className="mt-6 flex flex-col items-center gap-6 rounded-2xl border border-slate-200 bg-slate-50 p-5 text-center dark:border-slate-800 dark:bg-slate-900/50 sm:flex-row sm:gap-8 sm:p-7 sm:text-left">
            <div className="shrink-0 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm dark:border-slate-700">
                <div className="w-40 rounded-xl bg-white p-3.5 sm:w-44">
                    <QRCodeSVG
                        value={email}
                        size={176}
                        level="H"
                        bgColor="#ffffff"
                        fgColor="#2e1065"
                        imageSettings={{ src: QR_LOGO, height: 34, width: 34, excavate: true }}
                        style={{ width: "100%", height: "auto", display: "block" }}
                    />
                </div>
            </div>
            <div className="min-w-0">
                <p className="inline-flex items-center gap-2 rounded-full bg-violet-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                    <Smartphone size={13} /> Scan to view address
                </p>
                <p className="mt-3 text-lg font-bold text-slate-900 dark:text-white sm:text-xl">
                    Use this address on another device
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
                    Scan the code to display this email address. The QR code does not transfer your inbox session.
                </p>
                <p className="mt-3 break-all rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-bold text-violet-700 dark:border-slate-800 dark:bg-slate-950 dark:text-violet-300 sm:text-sm">
                    {email}
                </p>
            </div>
        </div>
    );
};

const TempEmail = () => {
    const [address, setAddress] = useState("");
    const [token, setToken] = useState("");
    const [expiresAt, setExpiresAt] = useState(null);
    const [messages, setMessages] = useState([]);
    const [selectedMsg, setSelectedMsg] = useState(null);

    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [msgLoading, setMsgLoading] = useState(false);

    const [errorMsg, setErrorMsg] = useState("");
    const [copied, setCopied] = useState(false);
    const [lastUpdated, setLastUpdated] = useState(null);
    const [currentTime, setCurrentTime] = useState(Date.now());
    const [showQR, setShowQR] = useState(false);
    const [openFaq, setOpenFaq] = useState(0);
    const [searchQuery, setSearchQuery] = useState("");
    const [readMessageIds, setReadMessageIds] = useState(() => new Set());
    const [otpCopied, setOtpCopied] = useState(false);
    const [visibleMessageCount, setVisibleMessageCount] = useState(20);
    const [selectedMessageIds, setSelectedMessageIds] = useState(() => new Set());
    const [deletingIds, setDeletingIds] = useState(() => new Set());
    const [bulkDeleting, setBulkDeleting] = useState(false);

    const deletedMessageIdsRef = useRef(new Set());
    const initialized = useRef(false);
    const requestInProgress = useRef(false);
    const messagesRequestInProgress = useRef(false);
    const copyTimeoutRef = useRef(null);
    const otpTimeoutRef = useRef(null);

    // Prevent responses from an older inbox changing the current inbox.
    const inboxGenerationRef = useRef(0);
    const messagesRequestIdRef = useRef(0);
    const messagesAbortRef = useRef(null);
    const messageRequestIdRef = useRef(0);

    const saveSession = useCallback((session) => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
            provider: SESSION_PROVIDER,
            address: session.address,
            token: session.token,
            expiresAt: session.expiresAt
        }));
    }, []);

    const clearSession = useCallback(() => {
        inboxGenerationRef.current += 1;
        messagesRequestIdRef.current += 1;
        messageRequestIdRef.current += 1;

        messagesAbortRef.current?.abort();
        messagesAbortRef.current = null;
        messagesRequestInProgress.current = false;

        localStorage.removeItem(STORAGE_KEY);

        setAddress("");
        setToken("");
        setExpiresAt(null);
        setMessages([]);
        setSelectedMsg(null);
        setReadMessageIds(new Set());
        setSearchQuery("");
        setVisibleMessageCount(20);
        setSelectedMessageIds(new Set());
        setLastUpdated(null);
        setRefreshing(false);
        setMsgLoading(false);
        deletedMessageIdsRef.current.clear();
    }, []);

    const generateEmail = useCallback(async (forceNew = false) => {
        if (requestInProgress.current) return;

        const generation = ++inboxGenerationRef.current;

        messagesRequestIdRef.current += 1;
        messageRequestIdRef.current += 1;
        messagesAbortRef.current?.abort();
        messagesAbortRef.current = null;
        messagesRequestInProgress.current = false;

        setRefreshing(false);
        setMsgLoading(false);
        setErrorMsg("");

        if (!forceNew) {
            try {
                const savedRaw = localStorage.getItem(STORAGE_KEY);

                if (savedRaw) {
                    const saved = JSON.parse(savedRaw);
                    const validSession =
                        saved?.provider === SESSION_PROVIDER &&
                        saved?.address &&
                        saved?.token &&
                        saved?.expiresAt &&
                        Number(saved.expiresAt) * 1000 > Date.now();

                    if (validSession) {
                        setAddress(saved.address);
                        setToken(saved.token);
                        setExpiresAt(Number(saved.expiresAt));
                        return;
                    }
                }
            } catch (error) {
                console.warn("Invalid saved inbox session:", error);
            }

            localStorage.removeItem(STORAGE_KEY);
        }

        requestInProgress.current = true;
        setLoading(true);

        const oldAddress = address;
        const oldToken = token;

        try {
            const response = await api.post("/api/inboxes");

            if (generation !== inboxGenerationRef.current) return;

            const inbox = response?.data?.inbox;

            if (
                !response?.data?.success ||
                !inbox?.address ||
                !inbox?.token ||
                !inbox?.expiresAt
            ) {
                throw new Error("Invalid inbox response");
            }

            const session = {
                address: inbox.address,
                token: inbox.token,
                expiresAt: Number(inbox.expiresAt)
            };

            setAddress(session.address);
            setToken(session.token);
            setExpiresAt(session.expiresAt);
            setMessages([]);
            setSelectedMsg(null);
            setLastUpdated(null);
            setReadMessageIds(new Set());
            setSearchQuery("");
            setVisibleMessageCount(20);
            setSelectedMessageIds(new Set());
            setShowQR(false);
            deletedMessageIdsRef.current.clear();

            saveSession(session);

            if (forceNew && oldAddress && oldToken) {
                api.delete(
                    `/api/inboxes/${encodeURIComponent(oldAddress)}`,
                    { headers: getAuthHeaders(oldToken) }
                ).catch((cleanupError) => {
                    console.warn("Previous inbox cleanup skipped:", cleanupError);
                });
            }
        } catch (error) {
            if (generation === inboxGenerationRef.current) {
                console.error("Error creating temporary inbox:", error);
                setErrorMsg(getErrorMessage(error));
            }
        } finally {
            if (generation === inboxGenerationRef.current) {
                setLoading(false);
                requestInProgress.current = false;
            }
        }
    }, [address, token, saveSession]);

    const fetchMessages = useCallback(async (manual = false) => {
        if (!address || !token || Number(expiresAt) * 1000 <= Date.now()) return;
        if (messagesRequestInProgress.current) return;

        const requestedAddress = address;
        const requestedToken = token;
        const generation = inboxGenerationRef.current;
        const requestId = ++messagesRequestIdRef.current;

        const controller = new AbortController();
        messagesAbortRef.current = controller;
        messagesRequestInProgress.current = true;

        if (manual) {
            setRefreshing(true);
            setErrorMsg("");
        }

        try {
            const response = await api.get(
                `/api/inboxes/${encodeURIComponent(requestedAddress)}/messages`,
                {
                    headers: getAuthHeaders(requestedToken),
                    signal: controller.signal
                }
            );

            if (
                generation !== inboxGenerationRef.current ||
                requestId !== messagesRequestIdRef.current
            ) return;

            if (!response?.data?.success) {
                throw new Error("Unable to load inbox");
            }

            const nextMessages = Array.isArray(response.data.messages)
                ? response.data.messages.filter(
                    (message) => !deletedMessageIdsRef.current.has(String(message.id))
                )
                : [];

            setMessages(nextMessages);
            setLastUpdated(new Date());
            setErrorMsg("");
        } catch (error) {
            if (error?.code === "ERR_CANCELED" || error?.name === "CanceledError") return;

            if (
                generation !== inboxGenerationRef.current ||
                requestId !== messagesRequestIdRef.current
            ) return;

            console.error("Error fetching inbox:", error);

            if (error?.response?.status === 401 || error?.response?.status === 403) {
                clearSession();
                setErrorMsg("Your inbox session is invalid. Create a new email to continue.");
            } else if (manual) {
                setErrorMsg(getErrorMessage(error));
            }
        } finally {
            if (requestId === messagesRequestIdRef.current) {
                messagesRequestInProgress.current = false;
                messagesAbortRef.current = null;
                setRefreshing(false);
            }
        }
    }, [address, token, expiresAt, clearSession]);

    const openMessage = async (messageId) => {
        if (!token || !messageId) return;

        const generation = inboxGenerationRef.current;
        const requestId = ++messageRequestIdRef.current;
        const requestedToken = token;

        setMsgLoading(true);
        setErrorMsg("");

        try {
            const response = await api.get(
                `/api/messages/${encodeURIComponent(messageId)}`,
                { headers: getAuthHeaders(requestedToken) }
            );

            if (
                generation !== inboxGenerationRef.current ||
                requestId !== messageRequestIdRef.current
            ) return;

            if (!response?.data?.success || !response?.data?.message) {
                throw new Error("Message not found");
            }

            setSelectedMsg(response.data.message);
            setReadMessageIds((previous) => new Set(previous).add(String(messageId)));
            setOtpCopied(false);
        } catch (error) {
            if (generation === inboxGenerationRef.current && requestId === messageRequestIdRef.current) {
                console.error("Error opening message:", error);
                setErrorMsg(getErrorMessage(error));
            }
        } finally {
            if (requestId === messageRequestIdRef.current) {
                setMsgLoading(false);
            }
        }
    };

    const deleteOneMessage = async (messageId) => {
        const id = String(messageId);
        if (!token || !id || deletingIds.has(id) || bulkDeleting) return;
        if (!window.confirm("Delete this email permanently?")) return;

        const generation = inboxGenerationRef.current;
        const requestedToken = token;

        setDeletingIds((previous) => new Set(previous).add(id));
        setErrorMsg("");

        try {
            await api.delete(`/api/messages/${encodeURIComponent(id)}`, {
                headers: getAuthHeaders(requestedToken)
            });

            if (generation !== inboxGenerationRef.current) return;

            deletedMessageIdsRef.current.add(id);
            setMessages((previous) => previous.filter((message) => String(message.id) !== id));
            setSelectedMessageIds((previous) => {
                const next = new Set(previous);
                next.delete(id);
                return next;
            });
            if (String(selectedMsg?.id) === id) setSelectedMsg(null);
        } catch (error) {
            if (generation === inboxGenerationRef.current) {
                console.error("Message delete failed:", error);
                setErrorMsg(getErrorMessage(error));
            }
        } finally {
            if (generation === inboxGenerationRef.current) {
                setDeletingIds((previous) => {
                    const next = new Set(previous);
                    next.delete(id);
                    return next;
                });
            }
        }
    };

    const toggleMessageSelection = (messageId) => {
        const id = String(messageId);
        setSelectedMessageIds((previous) => {
            const next = new Set(previous);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const deleteSelectedMessages = async () => {
        const ids = [...selectedMessageIds];
        if (!ids.length || !token || bulkDeleting) return;

        if (!window.confirm(`Delete ${ids.length} selected email${ids.length === 1 ? "" : "s"} permanently?`)) return;

        const generation = inboxGenerationRef.current;
        const requestedToken = token;

        setBulkDeleting(true);
        setErrorMsg("");
        const failed = [];

        for (const id of ids) {
            if (generation !== inboxGenerationRef.current) return;

            try {
                await api.delete(`/api/messages/${encodeURIComponent(id)}`, {
                    headers: getAuthHeaders(requestedToken)
                });
                deletedMessageIdsRef.current.add(id);
            } catch (error) {
                failed.push(id);
                console.error(`Could not delete message ${id}:`, error);
            }
        }

        if (generation !== inboxGenerationRef.current) return;

        const deleted = new Set(ids.filter((id) => !failed.includes(id)));
        setMessages((previous) => previous.filter((message) => !deleted.has(String(message.id))));
        setSelectedMessageIds(new Set(failed));

        if (selectedMsg && deleted.has(String(selectedMsg.id))) setSelectedMsg(null);
        if (failed.length) setErrorMsg(`${failed.length} email(s) could not be deleted. Please try again.`);

        setBulkDeleting(false);
    };

    const clearInboxMessages = async () => {
        if (!messages.length || !token || bulkDeleting) return;

        if (!window.confirm(`Delete all ${messages.length} emails from this inbox? Your email address will remain active.`)) return;

        const generation = inboxGenerationRef.current;
        const requestedToken = token;
        const ids = messages.map((message) => String(message.id));

        setBulkDeleting(true);
        setErrorMsg("");
        const failed = [];

        for (const id of ids) {
            if (generation !== inboxGenerationRef.current) return;

            try {
                await api.delete(`/api/messages/${encodeURIComponent(id)}`, {
                    headers: getAuthHeaders(requestedToken)
                });
                deletedMessageIdsRef.current.add(id);
            } catch (error) {
                failed.push(id);
                console.error(`Could not delete message ${id}:`, error);
            }
        }

        if (generation !== inboxGenerationRef.current) return;

        const deleted = new Set(ids.filter((id) => !failed.includes(id)));
        setMessages((previous) => previous.filter((message) => !deleted.has(String(message.id))));
        setSelectedMessageIds(new Set());
        setVisibleMessageCount(20);
        setSelectedMsg(null);

        if (failed.length) setErrorMsg(`${failed.length} email(s) could not be deleted. Please try again.`);
        setBulkDeleting(false);
    };

    useEffect(() => {
        if (initialized.current) return;
        initialized.current = true;
        generateEmail(false);
    }, [generateEmail]);

    useEffect(() => {
        if (!token || !address || !expiresAt || Number(expiresAt) * 1000 <= Date.now()) return;

        fetchMessages();

        const interval = setInterval(() => {
            if (Number(expiresAt) * 1000 <= Date.now()) {
                clearInterval(interval);
                return;
            }
            fetchMessages();
        }, REFRESH_INTERVAL);

        return () => clearInterval(interval);
    }, [token, address, expiresAt, fetchMessages]);

    useEffect(() => {
        setVisibleMessageCount(20);
    }, [searchQuery]);

    useEffect(() => () => {
        if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
        if (otpTimeoutRef.current) clearTimeout(otpTimeoutRef.current);
        messagesAbortRef.current?.abort();
    }, []);

    useEffect(() => {
        const interval = setInterval(() => setCurrentTime(Date.now()), 1000);
        return () => clearInterval(interval);
    }, []);

    const remainingTime = useMemo(() => {
        if (!expiresAt) return null;

        const remaining = Math.max(0, Math.floor(expiresAt - currentTime / 1000));
        return {
            remaining,
            hours: Math.floor(remaining / 3600),
            minutes: Math.floor((remaining % 3600) / 60),
            seconds: remaining % 60
        };
    }, [expiresAt, currentTime]);

    const copyToClipboard = async () => {
        if (!address) return;

        try {
            await navigator.clipboard.writeText(address);
            setCopied(true);
            if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
            copyTimeoutRef.current = setTimeout(() => setCopied(false), 1800);
        } catch (error) {
            console.error("Copy failed:", error);
            setErrorMsg("Unable to copy automatically. Please select the email address.");
        }
    };

    const copyOtpToClipboard = async () => {
        if (!detectedOtp) return;

        try {
            await navigator.clipboard.writeText(detectedOtp);
            setOtpCopied(true);
            if (otpTimeoutRef.current) clearTimeout(otpTimeoutRef.current);
            otpTimeoutRef.current = setTimeout(() => setOtpCopied(false), 1800);
        } catch (error) {
            console.error("OTP copy failed:", error);
            setErrorMsg("Unable to copy the verification code. Please select and copy it manually.");
        }
    };

    const sanitizedHtml = useMemo(() => {
        if (!selectedMsg?.body_html) return "";

        return DOMPurify.sanitize(selectedMsg.body_html, {
            USE_PROFILES: { html: true },
            FORBID_TAGS: ["img", "iframe", "form", "input", "video", "audio", "source"],
            FORBID_ATTR: ["srcset", "formaction"]
        });
    }, [selectedMsg]);

    const sender = selectedMsg?.from_address || "Unknown sender";
    const receivedCount = messages.length;
    const unreadCount = messages.filter((message) => !readMessageIds.has(String(message.id))).length;

    const filteredMessages = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        if (!query) return messages;

        return messages.filter((message) => [
            message.from_address,
            message.subject,
            message.body_text
        ].some((value) => String(value || "").toLowerCase().includes(query)));
    }, [messages, searchQuery]);

    const visibleMessages = filteredMessages.slice(0, visibleMessageCount);
    const hasMoreMessages = filteredMessages.length > visibleMessages.length;

    const allVisibleSelected = visibleMessages.length > 0 &&
        visibleMessages.every((message) => selectedMessageIds.has(String(message.id)));

    const toggleVisibleSelection = () => {
        setSelectedMessageIds((previous) => {
            const next = new Set(previous);
            if (allVisibleSelected) {
                visibleMessages.forEach((message) => next.delete(String(message.id)));
            } else {
                visibleMessages.forEach((message) => next.add(String(message.id)));
            }
            return next;
        });
    };

    const detectedOtp = useMemo(() => extractOtp(
        `${selectedMsg?.subject || ""} ${selectedMsg?.body_text || ""} ${selectedMsg?.body_html || ""}`
    ), [selectedMsg]);

    const isExpired = remainingTime?.remaining === 0;

    return (
        <div className="relative min-h-screen overflow-x-hidden bg-slate-50 text-slate-900 transition-colors dark:bg-[#0a0a14] dark:text-slate-100" style={{ fontFamily: 'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' }}>
            <Helmet>
                <title>Free Temp Mail - Disposable Temporary Email | GOOGIZ</title>
                <meta name="description" content="Create a free temporary email address instantly with GOOGIZ. Receive verification emails and OTP messages in your private disposable inbox." />
                <meta name="keywords" content="temporary email, temp mail, disposable email, free temp mail, temporary inbox, receive OTP online, throwaway email, burner email, 10 minute mail" />
                <meta name="robots" content="index, follow, max-image-preview:large" />
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
                <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
                <meta property="og:type" content="website" />
                <meta property="og:title" content="Free Temp Mail - Disposable Temporary Email | GOOGIZ" />
                <meta property="og:description" content="Get a free disposable email address in one click and read incoming messages live. No sign-up needed." />
                <meta property="og:url" content="https://www.googiz.com/temp-email" />
                <meta name="twitter:card" content="summary" />
                <link rel="canonical" href="https://www.googiz.com/temp-email" />
                <script type="application/ld+json">{JSON.stringify(JSON_LD)}</script>
            </Helmet>
            <div className="relative px-4 pb-16 pt-5 sm:px-6 sm:pb-20 sm:pt-7 lg:px-8 lg:pb-24 lg:pt-8">
                <div className="mx-auto w-full max-w-6xl">

                    {/* Hero */}
                    <header className="mx-auto mb-6 max-w-3xl text-center sm:mb-8">
                        <h1 className="text-3xl font-bold leading-tight tracking-tight text-slate-900 dark:text-white sm:text-4xl lg:text-[44px]">
                            Free Temporary{" "}
                            <span className="text-violet-700 dark:text-violet-400">Email</span>
                        </h1>
                        <p className={`${P} mx-auto mt-3 max-w-xl`}>
                            Temp mail protects your privacy and keeps your inbox spam-free.
                            Get a disposable address instantly and read incoming messages live.
                        </p>
                    </header>

                    {/* Address card */}
                    <section aria-label="Your temporary email address" className="mx-auto max-w-4xl">
                        <div className={`${CARD} p-5 sm:p-8 lg:p-10`}>
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 sm:text-sm">
                                    Your temporary email
                                </h2>
                                <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                                    <span className={`h-2 w-2 rounded-full ${token && !isExpired ? "animate-pulse bg-emerald-500" : "bg-amber-500"}`} />
                                    {!token ? "Creating inbox" : isExpired ? "Inbox expired" : "Inbox active"}
                                </span>
                            </div>

                            <div className="mt-4 flex min-h-[96px] items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 px-4 py-6 text-center dark:border-slate-800 dark:bg-slate-900/60 sm:min-h-[120px] sm:py-8">
                                {loading ? (
                                    <span className="inline-flex items-center gap-3 text-base font-bold text-violet-700 dark:text-violet-300 sm:text-xl">
                                        <LoaderCircle size={22} className="animate-spin" />
                                        Creating your inbox...
                                    </span>
                                ) : (
                                    <p
                                        aria-label="Your temporary email address"
                                        className="w-full select-all break-all font-mono text-lg font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl lg:text-4xl"
                                    >
                                        {address || "—"}
                                    </p>
                                )}
                            </div>

                            <div className="mt-5 grid grid-cols-2 gap-3 sm:mt-6 sm:grid-cols-3">
                                <button
                                    type="button"
                                    onClick={copyToClipboard}
                                    disabled={!address || loading}
                                    className={`${BTN_PRIMARY} col-span-2 sm:col-span-1`}
                                >
                                    {copied ? <Check size={18} /> : <Copy size={18} />}
                                    {copied ? "Copied!" : "Copy"}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => generateEmail(true)}
                                    disabled={loading}
                                    className={BTN_SOFT}
                                >
                                    {loading
                                        ? <LoaderCircle size={18} className="animate-spin" />
                                        : <Plus size={18} />}
                                    New Email
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setShowQR((value) => !value)}
                                    disabled={!address || loading}
                                    aria-expanded={showQR}
                                    className={BTN_SOFT}
                                >
                                    <QrCode size={18} />
                                    {showQR ? "Hide QR" : "QR Code"}
                                </button>
                            </div>

                            <AnimatePresence initial={false}>
                                {showQR && address && (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: "auto", opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        className="overflow-hidden"
                                    >
                                        <TempEmailQRCode email={address} />
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                                {[
                                    [Timer, "Time remaining", remainingTime
                                        ? isExpired
                                            ? "Expired"
                                            : `${remainingTime.hours}h ${remainingTime.minutes}m ${remainingTime.seconds}s`
                                        : "Calculating...", "bg-amber-100 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400"],
                                    [MailOpen, "Received emails", `${messages.length} ${messages.length === 1 ? "message" : "messages"}`, "bg-sky-100 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400"],
                                    [CalendarClock, "Expires", expiresAt ? formatDate(expiresAt) : "—", "bg-violet-100 text-violet-600 dark:bg-violet-500/10 dark:text-violet-300"]
                                ].map(([Icon, label, value, chip]) => (
                                    <div key={label} className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/30">
                                        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${chip}`}>
                                            <Icon size={19} />
                                        </span>
                                        <span className="min-w-0">
                                            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</span>
                                            <span className="mt-0.5 block truncate text-sm font-bold text-slate-900 dark:text-white sm:text-base">{value}</span>
                                        </span>
                                    </div>
                                ))}
                            </div>

                            {isExpired && (
                                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300">
                                    <span className="font-medium">This inbox has expired. Create a new address to receive more emails.</span>
                                    <button
                                        type="button"
                                        onClick={() => generateEmail(true)}
                                        disabled={loading}
                                        className="font-bold underline underline-offset-2"
                                    >
                                        Create new inbox
                                    </button>
                                </div>
                            )}

                            {errorMsg && (
                                <div role="alert" className="mt-5 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
                                    <AlertCircle size={18} className="mt-0.5 shrink-0" />
                                    <p>{errorMsg}</p>
                                </div>
                            )}
                        </div>
                    </section>

                    {/* Inbox */}
                    <section aria-label="Inbox" className="mx-auto mt-8 max-w-4xl sm:mt-10">
                        <div className={`${CARD} overflow-hidden`}>
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800 sm:px-8 sm:py-5">
                                <div className="flex items-center gap-3">
                                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-700 text-white">
                                        <Inbox size={21} />
                                    </span>
                                    <div>
                                        <h2 className="text-base font-bold sm:text-lg">Messages</h2>
                                        <p className="mt-0.5 text-xs text-slate-400 sm:text-sm">
                                            {receivedCount} received · {unreadCount} unread
                                        </p>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => fetchMessages(true)}
                                    disabled={refreshing || !token || !!isExpired}
                                    className={`${BTN_SOFT} !px-4 !py-2.5 !text-sm`}
                                >
                                    <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
                                    Refresh
                                </button>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-5 py-3 text-xs dark:bg-slate-800/20 sm:px-8">
                                <span className="flex items-center gap-2 font-semibold text-slate-500">
                                    <span className={`h-2 w-2 rounded-full ${token && !isExpired ? "animate-pulse bg-emerald-500" : "bg-slate-400"}`} />
                                    Auto-check every 12 seconds while active
                                </span>
                                <span className="text-slate-400">
                                    {lastUpdated
                                        ? `Last checked: ${lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`
                                        : "Waiting for inbox check..."}
                                </span>
                            </div>

                            {!selectedMsg && messages.length > 0 && (
                                <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800 sm:px-8">
                                    <div className="relative">
                                        <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                        <input
                                            type="text"
                                            value={searchQuery}
                                            onChange={(event) => setSearchQuery(event.target.value)}
                                            placeholder="Search sender, subject or message..."
                                            aria-label="Search inbox messages"
                                            className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-10 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:ring-violet-500/10"
                                        />
                                        {searchQuery && (
                                            <button
                                                type="button"
                                                onClick={() => setSearchQuery("")}
                                                aria-label="Clear search"
                                                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
                                            >
                                                <X size={16} />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            )}

                            <AnimatePresence mode="wait">
                                {selectedMsg ? (
                                    <motion.div
                                        key="message-detail"
                                        initial={{ opacity: 0, x: 12 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -12 }}
                                        className="p-5 sm:p-8"
                                    >
                                        <button
                                            type="button"
                                            onClick={() => setSelectedMsg(null)}
                                            className="mb-6 inline-flex items-center gap-2 rounded-lg text-sm font-bold text-slate-500 transition hover:text-violet-700"
                                        >
                                            <ArrowLeft size={17} />
                                            Back to inbox
                                        </button>

                                        <div className="mb-6 border-b border-slate-100 pb-5 dark:border-slate-800">
                                            <h3 className="break-words text-xl font-bold sm:text-2xl lg:text-3xl">
                                                {selectedMsg.subject || "(No Subject)"}
                                            </h3>
                                            <div className="mt-4 flex flex-wrap items-start justify-between gap-3 text-xs sm:text-sm">
                                                <div className="min-w-0">
                                                    <p className="break-all font-bold text-slate-700 dark:text-slate-200">
                                                        From: {sender}
                                                    </p>
                                                    <p className="mt-1 break-all text-slate-400">
                                                        To: {selectedMsg.to_address || address}
                                                    </p>
                                                </div>
                                                <span className="text-slate-400">
                                                    {formatDate(selectedMsg.created_at)}
                                                </span>
                                            </div>
                                        </div>

                                        {detectedOtp && (
                                            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 dark:border-emerald-500/20 dark:bg-emerald-500/10">
                                                <div>
                                                    <p className="text-xs font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">Possible verification code</p>
                                                    <p className="mt-1 font-mono text-2xl font-bold tracking-widest text-emerald-900 dark:text-emerald-200">{detectedOtp}</p>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={copyOtpToClipboard}
                                                    className={`${BTN} bg-emerald-700 text-white hover:bg-emerald-800`}
                                                >
                                                    {otpCopied ? <Check size={16} /> : <Copy size={16} />}
                                                    {otpCopied ? "Copied" : "Copy code"}
                                                </button>
                                            </div>
                                        )}

                                        <div
                                            className="min-h-[160px] overflow-x-auto rounded-2xl border border-slate-200 bg-white p-4 text-sm leading-7 text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 sm:p-6 sm:text-base"
                                            style={{ overflowWrap: "anywhere" }}
                                        >
                                            {selectedMsg.body_html ? (
                                                <div
                                                    className="prose prose-sm max-w-none dark:prose-invert sm:prose-base"
                                                    dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
                                                />
                                            ) : (
                                                <pre className="whitespace-pre-wrap break-words font-sans leading-7">
                                                    {selectedMsg.body_text || "This email has no text content."}
                                                </pre>
                                            )}
                                        </div>
                                    </motion.div>
                                ) : (
                                    <motion.div
                                        key="message-list"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                    >
                                        {messages.length === 0 ? (
                                            <div className="px-5 py-16 text-center sm:py-24">
                                                <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-slate-100 text-slate-400 dark:bg-slate-800/70 sm:h-24 sm:w-24">
                                                    <MailOpen size={40} className="animate-pulse" />
                                                </div>
                                                <h3 className="text-lg font-bold sm:text-xl">No messages</h3>
                                                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500 dark:text-slate-400">
                                                    Waiting for incoming messages. Share your address with a sender and emails will appear here automatically.
                                                </p>
                                                <button
                                                    type="button"
                                                    onClick={() => fetchMessages(true)}
                                                    disabled={refreshing || !token}
                                                    className={`${BTN_PRIMARY} mt-6 !py-3 !text-sm`}
                                                >
                                                    <RotateCw size={16} className={refreshing ? "animate-spin" : ""} />
                                                    Check for emails
                                                </button>
                                            </div>
                                        ) : filteredMessages.length === 0 ? (
                                            <div className="px-5 py-14 text-center sm:py-16">
                                                <Search size={30} className="mx-auto text-slate-300" />
                                                <h3 className="mt-3 font-bold text-slate-800 dark:text-white">No matching emails</h3>
                                                <p className="mt-1 text-sm text-slate-500">Try another sender, subject or keyword.</p>
                                                <button
                                                    type="button"
                                                    onClick={() => setSearchQuery("")}
                                                    className="mt-4 text-sm font-bold text-violet-700 hover:underline dark:text-violet-300"
                                                >
                                                    Clear search
                                                </button>
                                            </div>
                                        ) : (
                                            <div>
                                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/40 sm:px-6">
                                                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                                                        <input
                                                            type="checkbox"
                                                            checked={allVisibleSelected}
                                                            onChange={toggleVisibleSelection}
                                                            className="h-4 w-4 rounded border-slate-300 text-violet-700 focus:ring-violet-500"
                                                        />
                                                        Select visible ({visibleMessages.length})
                                                    </label>

                                                    <div className="flex flex-wrap items-center gap-2">
                                                        {selectedMessageIds.size > 0 && (
                                                            <button
                                                                type="button"
                                                                onClick={deleteSelectedMessages}
                                                                disabled={bulkDeleting}
                                                                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300"
                                                            >
                                                                {bulkDeleting
                                                                    ? <LoaderCircle size={14} className="animate-spin" />
                                                                    : <Trash2 size={14} />}
                                                                Delete selected ({selectedMessageIds.size})
                                                            </button>
                                                        )}

                                                        <button
                                                            type="button"
                                                            onClick={clearInboxMessages}
                                                            disabled={bulkDeleting || messages.length === 0}
                                                            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-500/20 dark:bg-slate-900 dark:text-rose-300"
                                                        >
                                                            <Trash2 size={14} /> Clear Inbox
                                                        </button>
                                                    </div>
                                                </div>

                                                {/* Fixed: one natural-height list wrapper; no nested scrolling */}
                                                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                                    {visibleMessages.map((msg) => {
                                                        const id = String(msg.id);
                                                        const isDeleting = deletingIds.has(id);

                                                        return (
                                                            <div key={id} className="group flex items-start gap-2 px-3 py-3 transition hover:bg-slate-50 dark:hover:bg-slate-800/40 sm:gap-3 sm:px-5 sm:py-4">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={selectedMessageIds.has(id)}
                                                                    onChange={() => toggleMessageSelection(id)}
                                                                    aria-label={`Select email from ${msg.from_address || "unknown sender"}`}
                                                                    className="mt-3 h-4 w-4 shrink-0 rounded border-slate-300 text-violet-700 focus:ring-violet-500"
                                                                />

                                                                <button
                                                                    type="button"
                                                                    onClick={() => openMessage(msg.id)}
                                                                    className="flex min-w-0 flex-1 items-start gap-3 text-left sm:gap-4"
                                                                >
                                                                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold uppercase text-white sm:h-12 sm:w-12 sm:text-base ${avatarFor(msg.from_address)}`}>
                                                                        {(msg.from_address || "?")[0]}
                                                                    </span>

                                                                    <span className="min-w-0 flex-1">
                                                                        <span className="flex items-baseline justify-between gap-3">
                                                                            <span className="flex min-w-0 items-center gap-2">
                                                                                {!readMessageIds.has(id) && (
                                                                                    <span className="h-2 w-2 shrink-0 rounded-full bg-violet-600" aria-label="Unread" />
                                                                                )}
                                                                                <span className={`truncate text-sm group-hover:text-violet-700 dark:text-slate-200 sm:text-base ${readMessageIds.has(id) ? "font-medium text-slate-600" : "font-bold text-slate-900 dark:text-white"}`}>
                                                                                    {msg.from_address || "Unknown sender"}
                                                                                </span>
                                                                            </span>
                                                                            <span className="shrink-0 text-[11px] text-slate-400 sm:text-xs">
                                                                                {formatDate(msg.created_at)}
                                                                            </span>
                                                                        </span>

                                                                        <span className="mt-1 block truncate text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                                                                            {msg.subject || "(No Subject)"}
                                                                        </span>
                                                                        <span className="mt-0.5 line-clamp-2 break-words text-xs leading-5 text-slate-500 dark:text-slate-400 sm:text-sm">
                                                                            {msg.body_text || "Open this email to read its content."}
                                                                        </span>
                                                                    </span>
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    onClick={() => deleteOneMessage(id)}
                                                                    disabled={isDeleting || bulkDeleting}
                                                                    aria-label="Delete email"
                                                                    title="Delete email"
                                                                    className="mt-2 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
                                                                >
                                                                    {isDeleting
                                                                        ? <LoaderCircle size={17} className="animate-spin" />
                                                                        : <Trash2 size={17} />}
                                                                </button>
                                                            </div>
                                                        );
                                                    })}
                                                </div>

                                                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 dark:border-slate-800 sm:px-6">
                                                    <span className="text-xs text-slate-500 dark:text-slate-400">
                                                        Showing {visibleMessages.length} of {filteredMessages.length} matching emails
                                                    </span>
                                                    {hasMoreMessages && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setVisibleMessageCount((count) => count + 20)}
                                                            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                                                        >
                                                            Load 20 more
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {msgLoading && (
                                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/30 p-4 backdrop-blur-sm">
                                    <div className="flex items-center gap-3 rounded-2xl bg-white px-6 py-5 shadow-xl dark:bg-slate-900">
                                        <LoaderCircle size={22} className="animate-spin text-violet-700" />
                                        <span className="text-sm font-bold text-slate-700 dark:text-white">
                                            Loading email...
                                        </span>
                                    </div>
                                </div>
                            )}
                        </div>
                    </section>

                    {/* How it works and FAQ */}
                    <article className="mx-auto mt-14 max-w-4xl space-y-10 sm:mt-16">
                        <section className={`${CARD} p-6 sm:p-8`} aria-labelledby="how-it-works">
                            <h2 id="how-it-works" className={H2}>How GOOGIZ Temp Mail works</h2>
                            <p className={`${P} mt-3`}>
                                Create a temporary email address, use it for a one-time registration or verification, and read incoming messages here. Your inbox is available for up to 24 hours.
                            </p>

                            <div className="mt-6 grid gap-4 sm:grid-cols-3">
                                {[
                                    ["01", "Copy your address", "Use the generated address on the website that needs an email."],
                                    ["02", "Wait for delivery", "Messages are checked automatically while your inbox is active."],
                                    ["03", "Read your email", "Open a message here and copy any verification details you need."]
                                ].map(([number, title, description]) => (
                                    <div key={number} className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50">
                                        <span className="text-xs font-bold text-violet-700 dark:text-violet-300">{number}</span>
                                        <h3 className="mt-2 font-bold">{title}</h3>
                                        <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-400">{description}</p>
                                    </div>
                                ))}
                            </div>
                        </section>

                        <section aria-labelledby="faq">
                            <h2 id="faq" className={`${H2} text-center`}>Frequently asked questions</h2>
                            <p className="mt-2 text-center text-sm text-slate-500 dark:text-slate-400">
                                Quick answers about using a temporary inbox.
                            </p>

                            <div className={`${CARD} mt-6 divide-y divide-slate-100 overflow-hidden dark:divide-slate-800`}>
                                {FAQS.map(([question, answer], index) => {
                                    const open = openFaq === index;

                                    return (
                                        <div key={question}>
                                            <button
                                                type="button"
                                                onClick={() => setOpenFaq(open ? -1 : index)}
                                                aria-expanded={open}
                                                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/40 sm:px-6"
                                            >
                                                <span className="text-sm font-semibold sm:text-base">{question}</span>
                                                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition ${open ? "bg-violet-700 text-white" : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"}`}>
                                                    <ChevronDown size={18} className={`transition-transform ${open ? "rotate-180" : ""}`} />
                                                </span>
                                            </button>

                                            <AnimatePresence initial={false}>
                                                {open && (
                                                    <motion.div
                                                        initial={{ height: 0, opacity: 0 }}
                                                        animate={{ height: "auto", opacity: 1 }}
                                                        exit={{ height: 0, opacity: 0 }}
                                                        className="overflow-hidden"
                                                    >
                                                        <p className="px-5 pb-5 text-sm leading-7 text-slate-600 dark:text-slate-400 sm:px-6">
                                                            {answer}
                                                        </p>
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>
                                        </div>
                                    );
                                })}
                            </div>
                        </section>
                    </article>

                    <footer className="mt-16 text-center sm:mt-20">
                        <div className="mb-3 flex items-center justify-center gap-2 text-xs font-bold text-slate-400 sm:text-sm">
                            <ShieldCheck size={16} />
                            PRIVACY CONSCIOUS · SIMPLE · EASY TO USE
                        </div>
                        <p className="text-xs text-slate-400 sm:text-sm">
                            Powered by GOOGIZ Tools. Keep your real inbox clean.
                        </p>
                    </footer>

                    <div className="mt-10 sm:mt-12">
                        <RelatedTools categoryId="utility" />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TempEmail;
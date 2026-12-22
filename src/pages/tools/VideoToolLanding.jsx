
import React, { useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  Scissors,
  Check,
  ArrowRight,
  ArrowUpRight,
  ShieldCheck,
  Zap,
  MonitorSmartphone,
  Crop,
  RotateCw,
  FileVideo,
  Film,
  Minimize2,
  Play,
  Sparkles,
  LockKeyhole,
  ChevronDown,
  Video,
  RefreshCw,
  Download,
  Clock3,
} from "lucide-react";

import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import useSeo, { SITE_URL } from "./video-studio/useSeo.js";
import {
  videoToolPages,
  pageBySlug,
} from "./video-studio/seoPages.js";

// --------------------------------------------------
// TOOL CONFIGURATION
// --------------------------------------------------

const TOOL_CONFIG = {
  "video-cutter": {
    icon: Scissors,
    eyebrow: "VIDEO EDITING TOOL",
    color: "blue",
    visualTitle: "Trim videos with precision",
    visualDescription:
      "Remove unwanted sections and keep the moments that matter.",
    action: "Trim & Cut",
    visualIcon: Scissors,
  },

  "video-compress": {
    icon: Minimize2,
    eyebrow: "VIDEO OPTIMIZATION",
    color: "violet",
    visualTitle: "Make video files smaller",
    visualDescription:
      "Reduce video file size while preserving as much visual quality as possible.",
    action: "Compress Video",
    visualIcon: Zap,
  },

  "video-convert": {
    icon: RefreshCw,
    eyebrow: "VIDEO FORMAT CONVERTER",
    color: "cyan",
    visualTitle: "Convert videos between formats",
    visualDescription:
      "Prepare your videos for different devices and platforms.",
    action: "Convert Video",
    visualIcon: RefreshCw,
  },

  "video-rotate": {
    icon: RotateCw,
    eyebrow: "VIDEO ORIENTATION",
    color: "emerald",
    visualTitle: "Fix your video orientation",
    visualDescription:
      "Rotate and flip videos to get the correct viewing direction.",
    action: "Rotate Video",
    visualIcon: RotateCw,
  },

  "video-crop": {
    icon: Crop,
    eyebrow: "VIDEO CROPPING TOOL",
    color: "orange",
    visualTitle: "Crop videos to your preferred frame",
    visualDescription:
      "Adjust video framing for different aspect ratios and social platforms.",
    action: "Crop Video",
    visualIcon: Crop,
  },

  "video-to-gif": {
    icon: Film,
    eyebrow: "VIDEO TO GIF CONVERTER",
    color: "pink",
    visualTitle: "Turn video clips into GIFs",
    visualDescription:
      "Transform video moments into shareable animated GIF files.",
    action: "Create GIF",
    visualIcon: Film,
  },
};

const DEFAULT_CONFIG = {
  icon: Video,
  eyebrow: "ONLINE VIDEO TOOL",
  color: "blue",
  visualTitle: "Edit videos directly in your browser",
  visualDescription:
    "Explore simple video editing tools designed to make your workflow easier.",
  action: "Start Editing",
  visualIcon: Video,
};

// --------------------------------------------------
// COLOR SYSTEM
// --------------------------------------------------

const COLOR_STYLES = {
  blue: {
    icon: "bg-blue-100 text-blue-700",
    soft: "bg-blue-50",
    border: "border-blue-100",
    text: "text-blue-700",
    button: "bg-blue-600 hover:bg-blue-700",
    dot: "bg-blue-500",
  },
  violet: {
    icon: "bg-violet-100 text-violet-700",
    soft: "bg-violet-50",
    border: "border-violet-100",
    text: "text-violet-700",
    button: "bg-violet-600 hover:bg-violet-700",
    dot: "bg-violet-500",
  },
  cyan: {
    icon: "bg-cyan-100 text-cyan-700",
    soft: "bg-cyan-50",
    border: "border-cyan-100",
    text: "text-cyan-700",
    button: "bg-cyan-600 hover:bg-cyan-700",
    dot: "bg-cyan-500",
  },
  emerald: {
    icon: "bg-emerald-100 text-emerald-700",
    soft: "bg-emerald-50",
    border: "border-emerald-100",
    text: "text-emerald-700",
    button: "bg-emerald-600 hover:bg-emerald-700",
    dot: "bg-emerald-500",
  },
  orange: {
    icon: "bg-orange-100 text-orange-700",
    soft: "bg-orange-50",
    border: "border-orange-100",
    text: "text-orange-700",
    button: "bg-orange-600 hover:bg-orange-700",
    dot: "bg-orange-500",
  },
  pink: {
    icon: "bg-pink-100 text-pink-700",
    soft: "bg-pink-50",
    border: "border-pink-100",
    text: "text-pink-700",
    button: "bg-pink-600 hover:bg-pink-700",
    dot: "bg-pink-500",
  },
};

// --------------------------------------------------
// HELPER COMPONENTS
// --------------------------------------------------

function SectionHeading({ eyebrow, title, description }) {
  return (
    <div className="mx-auto mb-10 max-w-2xl text-center">
      {eyebrow && (
        <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-blue-700">
          <Sparkles size={13} />
          {eyebrow}
        </span>
      )}

      <h2 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl md:text-4xl">
        {title}
      </h2>

      {description && (
        <p className="mt-4 text-sm leading-7 text-slate-600 sm:text-base">
          {description}
        </p>
      )}
    </div>
  );
}

function ToolVisual({ config }) {
  const VisualIcon = config.visualIcon;
  const colors = COLOR_STYLES[config.color] || COLOR_STYLES.blue;

  return (
    <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-xl shadow-slate-200/50 sm:p-7">
      <div
        className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-blue-100/60 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative">
        <div className="mb-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
              <Video size={18} />
            </div>

            <div>
              <p className="text-sm font-extrabold text-slate-900">
                GOOGIZ Studio
              </p>
              <p className="text-[11px] text-slate-400">
                Video workspace
              </p>
            </div>
          </div>

          <span className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
            Ready to edit
          </span>
        </div>

        <div className="relative flex min-h-48 items-center justify-center overflow-hidden rounded-2xl bg-slate-950 p-6 sm:min-h-60">
          <div
            className="absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,255,255,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.08) 1px, transparent 1px)",
              backgroundSize: "25px 25px",
            }}
            aria-hidden="true"
          />

          <div className="relative flex flex-col items-center gap-4 text-center">
            <div
              className={`flex h-16 w-16 items-center justify-center rounded-2xl ${colors.icon}`}
            >
              <VisualIcon size={32} />
            </div>

            <div>
              <p className="text-lg font-extrabold text-white sm:text-xl">
                {config.visualTitle}
              </p>
              <p className="mt-2 max-w-sm text-xs leading-6 text-slate-400 sm:text-sm">
                {config.visualDescription}
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-4 py-2 text-xs font-bold text-white">
              <Play size={13} fill="currentColor" />
              {config.action}
            </div>
          </div>
        </div>

        <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50 p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700">
              Editing workspace preview
            </span>
            <span className="text-[11px] text-slate-400">
              Illustration
            </span>
          </div>

          <div className="flex gap-1.5">
            <div className="h-2 flex-1 rounded-full bg-blue-500" />
            <div className="h-2 flex-1 rounded-full bg-violet-400" />
            <div className="h-2 flex-1 rounded-full bg-cyan-400" />
            <div className="h-2 flex-1 rounded-full bg-emerald-400" />
          </div>

          <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
            <span>Video tools</span>
            <span>GOOGIZ</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function TrustItem({ icon: Icon, title, description }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
        <Icon size={19} />
      </div>

      <div>
        <p className="text-sm font-bold text-slate-900">{title}</p>
        <p className="mt-0.5 text-xs text-slate-500">{description}</p>
      </div>
    </div>
  );
}

// --------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------

export default function VideoToolLanding({ slug }) {
  const page = pageBySlug(slug);

  const [openFaq, setOpenFaq] = useState(0);

  const path = `/${slug}`;

  const config = TOOL_CONFIG[slug] || DEFAULT_CONFIG;
  const colors =
    COLOR_STYLES[config.color] || COLOR_STYLES.blue;

  const Icon = config.icon;

  const steps = Array.isArray(page?.steps) ? page.steps : [];
  const features = Array.isArray(page?.features)
    ? page.features
    : [];
  const faqs = Array.isArray(page?.faq) ? page.faq : [];
  const relatedSlugs = Array.isArray(page?.related)
    ? page.related
    : [];

  // ------------------------------------------------
  // RELATED TOOLS
  // ------------------------------------------------

  const related = useMemo(() => {
    return relatedSlugs
      .map((slug) =>
        videoToolPages.find((item) => item.slug === slug)
      )
      .filter(Boolean);
  }, [relatedSlugs]);

  // ------------------------------------------------
  // STRUCTURED DATA
  // ------------------------------------------------

  const jsonLd = useMemo(() => {
    if (!page) return [];

    const schemas = [
      {
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: page.h1,
        url: SITE_URL + path,
        description: page.description,
        applicationCategory: "MultimediaApplication",
        operatingSystem: "Any (web browser)",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
        featureList: features,
      },

      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: SITE_URL + "/",
          },
          {
            "@type": "ListItem",
            position: 2,
            name: page.h1,
            item: SITE_URL + path,
          },
        ],
      },
    ];

    if (faqs.length > 0) {
      schemas.push({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faqs.map((faq) => ({
          "@type": "Question",
          name: faq.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.a,
          },
        })),
      });
    }

    return schemas;
  }, [page, path, features, faqs]);

  // ------------------------------------------------
  // SEO
  // ------------------------------------------------

  useSeo({
    title: page?.title || "GOOGIZ Video Tools",
    description: page?.description || "",
    path,
    jsonLd,
  });

  if (!page) {
    return <Navigate to="/" replace />;
  }

  // ------------------------------------------------
  // CTA
  // ------------------------------------------------

  const Cta = ({ label = "Start Editing for Free", secondary = false }) => (
    <Link
      to="/video-studio"
      className={
        secondary
          ? "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-bold text-slate-800 transition hover:border-blue-300 hover:bg-blue-50"
          : `inline-flex items-center justify-center gap-2 rounded-xl ${colors.button} px-7 py-4 text-sm font-extrabold text-white shadow-lg shadow-blue-900/10 transition hover:-translate-y-0.5`
      }
    >
      {label}
      <ArrowRight size={18} />
    </Link>
  );

  // ------------------------------------------------
  // RENDER
  // ------------------------------------------------

  return (
    <div className="min-h-screen overflow-hidden bg-[#F8FAFC] text-slate-900">
      <Navbar />

      <main>
        {/* ==========================================
            HERO SECTION
        ========================================== */}

        <section className="relative overflow-hidden border-b border-slate-100 bg-white pt-28 sm:pt-32">
          <div
            className="pointer-events-none absolute -left-40 top-10 h-96 w-96 rounded-full bg-blue-100/50 blur-3xl"
            aria-hidden="true"
          />

          <div
            className="pointer-events-none absolute -right-40 top-20 h-96 w-96 rounded-full bg-indigo-100/40 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative mx-auto max-w-7xl px-5 pb-16 sm:px-8 sm:pb-24">
            {/* Breadcrumb */}

            <nav
              aria-label="Breadcrumb"
              className="mb-10 text-xs font-medium text-slate-500 sm:text-sm"
            >
              <ol className="flex flex-wrap items-center gap-2">
                <li>
                  <Link
                    to="/"
                    className="transition hover:text-blue-700"
                  >
                    Home
                  </Link>
                </li>

                <li aria-hidden="true">/</li>

                <li>
                  <Link
                    to="/video-studio"
                    className="transition hover:text-blue-700"
                  >
                    Video Studio
                  </Link>
                </li>

                <li aria-hidden="true">/</li>

                <li
                  className="font-bold text-slate-800"
                  aria-current="page"
                >
                  {page.h1}
                </li>
              </ol>
            </nav>

            <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
              {/* Hero Content */}

              <div>
                <div
                  className={`mb-6 inline-flex items-center gap-2 rounded-full border ${colors.border} ${colors.soft} px-4 py-2`}
                >
                  <Icon size={15} className={colors.text} />

                  <span
                    className={`text-[11px] font-extrabold tracking-wider ${colors.text}`}
                  >
                    {config.eyebrow}
                  </span>
                </div>

                <h1 className="max-w-2xl text-4xl font-black leading-[1.12] tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">
                  {page.h1}
                </h1>

                <p className="mt-6 max-w-xl text-base leading-8 text-slate-600 sm:text-lg">
                  {page.intro}
                </p>

                {page.bn && (
                  <p
                    lang="bn"
                    className="mt-4 max-w-xl text-sm leading-8 text-slate-500 sm:text-base"
                  >
                    {page.bn}
                  </p>
                )}

                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <Cta label="Start Editing for Free" />

                  <Cta
                    label="Explore All Tools"
                    secondary
                  />
                </div>

                <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-xs font-semibold text-slate-500">
                  <span className="flex items-center gap-2">
                    <ShieldCheck
                      size={16}
                      className="text-emerald-600"
                    />
                    Browser-based processing
                  </span>

                  <span className="flex items-center gap-2">
                    <LockKeyhole
                      size={15}
                      className="text-blue-600"
                    />
                    Files stay on your device
                  </span>
                </div>
              </div>

              {/* Hero Visual */}

              <div className="relative mx-auto w-full max-w-xl">
                <ToolVisual config={config} />

                <div className="absolute -bottom-5 -left-3 hidden rounded-2xl border border-slate-100 bg-white p-4 shadow-xl sm:block">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                      <Check size={20} />
                    </div>

                    <div>
                      <p className="text-xs font-extrabold text-slate-900">
                        Simple workflow
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Select, edit and download
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==========================================
            TRUST SECTION
        ========================================== */}

        <section className="border-b border-slate-100 bg-white py-8">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-7 px-5 sm:grid-cols-2 sm:px-8 lg:grid-cols-4">
            <TrustItem
              icon={Zap}
              title="Simple to Use"
              description="Straightforward editing workflow"
            />

            <TrustItem
              icon={ShieldCheck}
              title="Privacy Focused"
              description="Browser-based file processing"
            />

            <TrustItem
              icon={MonitorSmartphone}
              title="Multi-Device"
              description="Responsive browser experience"
            />

            <TrustItem
              icon={Clock3}
              title="Quick Workflow"
              description="Get started in a few simple steps"
            />
          </div>
        </section>

        {/* ==========================================
            TOOL SHOWCASE
        ========================================== */}

        <section className="py-20 sm:py-24">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-2">
            <div>
              <span className="mb-4 inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-blue-700">
                <Sparkles size={15} />
                Designed for simplicity
              </span>

              <h2 className="text-3xl font-black leading-tight tracking-tight text-slate-950 sm:text-4xl">
                {config.visualTitle}
              </h2>

              <p className="mt-5 text-base leading-8 text-slate-600">
                {config.visualDescription}
              </p>

              <ul className="mt-8 space-y-4">
                {[
                  "Easy-to-understand editing workflow",
                  "No complicated software installation",
                  "Designed for everyday video editing tasks",
                ].map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 text-sm font-medium text-slate-700"
                  >
                    <Check
                      size={19}
                      className="mt-0.5 shrink-0 text-emerald-600"
                    />
                    {item}
                  </li>
                ))}
              </ul>

              <div className="mt-9">
                <Cta label={config.action} />
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xl shadow-slate-200/50 sm:p-8">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <p className="text-sm font-extrabold text-slate-900">
                    Your editing workflow
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    A simple way to get started
                  </p>
                </div>

                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl ${colors.icon}`}
                >
                  <Icon size={22} />
                </div>
              </div>

              <div className="space-y-4">
                {[
                  {
                    icon: FileVideo,
                    title: "Select your video",
                    desc: "Choose a video file from your device.",
                  },
                  {
                    icon: Icon,
                    title: "Apply your changes",
                    desc: "Use the available editing controls.",
                  },
                  {
                    icon: Download,
                    title: "Download your result",
                    desc: "Save your processed video.",
                  },
                ].map((item, index) => {
                  const StepIcon = item.icon;

                  return (
                    <div
                      key={item.title}
                      className="flex items-center gap-4 rounded-2xl border border-slate-100 bg-slate-50 p-4"
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-blue-700 shadow-sm">
                        <StepIcon size={20} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-slate-900">
                          {index + 1}. {item.title}
                        </p>

                        <p className="mt-1 text-xs leading-5 text-slate-500">
                          {item.desc}
                        </p>
                      </div>

                      <Check
                        size={18}
                        className="shrink-0 text-emerald-600"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ==========================================
            HOW IT WORKS
        ========================================== */}

        {steps.length > 0 && (
          <section className="border-y border-slate-100 bg-white py-20 sm:py-24">
            <div className="mx-auto max-w-7xl px-5 sm:px-8">
              <SectionHeading
                eyebrow="Simple workflow"
                title="How to use this video tool"
                description="Follow these simple steps to get started with your video."
              />

              <ol className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {steps.map((step, index) => (
                  <li
                    key={`${index}-${step}`}
                    className="group rounded-2xl border border-slate-200 bg-white p-6 transition duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
                  >
                    <div className="mb-5 flex items-center justify-between">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-lg font-black text-blue-700 transition group-hover:bg-blue-600 group-hover:text-white">
                        {String(index + 1).padStart(2, "0")}
                      </span>

                      <ArrowUpRight
                        size={20}
                        className="text-slate-300 transition group-hover:text-blue-600"
                      />
                    </div>

                    <p className="text-sm leading-7 text-slate-700">
                      {step}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        )}

        {/* ==========================================
            FEATURES
        ========================================== */}

        {features.length > 0 && (
          <section className="py-20 sm:py-24">
            <div className="mx-auto max-w-7xl px-5 sm:px-8">
              <SectionHeading
                eyebrow="Key capabilities"
                title="What you can do"
                description={`Discover the capabilities of ${page.h1} and make your video editing workflow simpler.`}
              />

              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {features.map((feature, index) => (
                  <li
                    key={feature}
                    className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-blue-200 hover:shadow-md"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                      <Check size={20} />
                    </div>

                    <div>
                      <p className="text-sm font-semibold leading-6 text-slate-700">
                        {feature}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* ==========================================
            PRIVACY SECTION
        ========================================== */}

        <section className="border-y border-slate-100 bg-white py-16 sm:py-20">
          <div className="mx-auto grid max-w-7xl items-center gap-8 px-5 sm:px-8 md:grid-cols-2">
            <div>
              <span className="mb-4 inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                <ShieldCheck size={16} />
                Privacy-focused experience
              </span>

              <h2 className="text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
                Edit videos with privacy in mind
              </h2>

              <p className="mt-5 text-sm leading-8 text-slate-600 sm:text-base">
                Use GOOGIZ video tools directly in your browser. Your files
                stay on your device during processing, so you can work without
                uploading your videos to a remote editing server.
              </p>
            </div>

            <div className="rounded-3xl bg-slate-950 p-7 text-white sm:p-10">
              <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
                <LockKeyhole size={28} />
              </div>

              <h3 className="text-xl font-extrabold">
                Your files, your device
              </h3>

              <p className="mt-3 text-sm leading-7 text-slate-400">
                Browser-based processing helps keep your video files on your
                device while you use the supported tools.
              </p>

              <div className="mt-7 flex items-center gap-2 text-sm font-bold text-emerald-400">
                <Check size={17} />
                No server upload for supported processing
              </div>
            </div>
          </div>
        </section>

        {/* ==========================================
            FAQ
        ========================================== */}

        {faqs.length > 0 && (
          <section className="py-20 sm:py-24">
            <div className="mx-auto max-w-4xl px-5 sm:px-8">
              <SectionHeading
                eyebrow="Help center"
                title="Frequently Asked Questions"
                description={`Find answers to common questions about ${page.h1}.`}
              />

              <div className="space-y-3">
                {faqs.map((faq, index) => {
                  const isOpen = openFaq === index;

                  const answerId = `faq-answer-${slug}-${index}`;

                  return (
                    <div
                      key={faq.q}
                      className={`overflow-hidden rounded-2xl border bg-white transition ${
                        isOpen
                          ? "border-blue-200 shadow-sm"
                          : "border-slate-200"
                      }`}
                    >
                      <h3>
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          aria-controls={answerId}
                          onClick={() =>
                            setOpenFaq(isOpen ? -1 : index)
                          }
                          className="flex w-full items-center justify-between gap-4 p-5 text-left sm:p-6"
                        >
                          <span className="text-sm font-bold leading-6 text-slate-900 sm:text-base">
                            {faq.q}
                          </span>

                          <ChevronDown
                            size={20}
                            className={`shrink-0 text-slate-500 transition-transform duration-200 ${
                              isOpen ? "rotate-180 text-blue-600" : ""
                            }`}
                          />
                        </button>
                      </h3>

                      <div
                        id={answerId}
                        hidden={!isOpen}
                      >
                        <div className="border-t border-slate-100 px-5 pb-6 pt-4 text-sm leading-7 text-slate-600 sm:px-6">
                          {faq.a}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* ==========================================
            RELATED TOOLS
        ========================================== */}

        {related.length > 0 && (
          <section
            id="related-tools"
            className="border-y border-slate-100 bg-white py-20 sm:py-24"
          >
            <div className="mx-auto max-w-7xl px-5 sm:px-8">
              <SectionHeading
                eyebrow="Explore more"
                title="More Video Editing Tools"
                description="Discover other useful online video tools from GOOGIZ."
              />

              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {related.map((tool) => {
                  const toolConfig =
                    TOOL_CONFIG[tool.slug] || DEFAULT_CONFIG;

                  const ToolIcon = toolConfig.icon;

                  const toolColors =
                    COLOR_STYLES[toolConfig.color] ||
                    COLOR_STYLES.blue;

                  return (
                    <Link
                      key={tool.slug}
                      to={`/${tool.slug}`}
                      className="group rounded-2xl border border-slate-200 bg-white p-6 transition duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl"
                    >
                      <div className="mb-5 flex items-center justify-between">
                        <div
                          className={`flex h-12 w-12 items-center justify-center rounded-2xl ${toolColors.icon}`}
                        >
                          <ToolIcon size={23} />
                        </div>

                        <ArrowUpRight
                          size={20}
                          className="text-slate-300 transition group-hover:text-blue-600"
                        />
                      </div>

                      <h3 className="text-base font-extrabold text-slate-900 transition group-hover:text-blue-700">
                        {tool.h1}
                      </h3>

                      {tool.intro && (
                        <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-500">
                          {tool.intro}
                        </p>
                      )}

                      <span className="mt-5 inline-flex items-center gap-2 text-xs font-extrabold text-blue-700">
                        Explore Tool
                        <ArrowRight size={14} />
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* ==========================================
            FINAL CTA
        ========================================== */}

        <section className="px-5 py-20 sm:px-8 sm:py-24">
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-slate-950 px-6 py-14 text-center sm:px-12 sm:py-20">
            <div
              className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-blue-600/30 blur-3xl"
              aria-hidden="true"
            />

            <div
              className="pointer-events-none absolute -bottom-20 -right-20 h-72 w-72 rounded-full bg-violet-600/20 blur-3xl"
              aria-hidden="true"
            />

            <div className="relative">
              <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-blue-300">
                <Icon size={27} />
              </div>

              <h2 className="mx-auto max-w-2xl text-3xl font-black leading-tight tracking-tight text-white sm:text-4xl md:text-5xl">
                Ready to edit your videos?
              </h2>

              <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-slate-300 sm:text-base">
                Explore GOOGIZ Video Studio and discover simple tools to
                make your video editing workflow easier.
              </p>

              <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
                <Link
                  to="/video-studio"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-7 py-4 text-sm font-extrabold text-slate-950 transition hover:bg-blue-50"
                >
                  Start Editing for Free
                  <ArrowRight size={18} />
                </Link>

                <Link
                  to="/video-studio"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-7 py-4 text-sm font-bold text-white transition hover:bg-white/10"
                >
                  Explore Video Studio
                </Link>
              </div>

              <p className="mt-6 text-xs text-slate-400">
                Simple tools. Convenient editing. Browser-based experience.
              </p>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

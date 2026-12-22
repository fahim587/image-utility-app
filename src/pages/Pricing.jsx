import React from "react";
import { useAuth } from "./AuthContext";
import { Check, Sparkles, Crown, Layers3 } from "lucide-react";
import SubscribeButton from "../components/SubscribeButton";

export default function Pricing() {
  const { user, loading } = useAuth();
  const userPlan = String(user?.plan || "free").trim().toLowerCase();

  return (
    <div className="min-h-screen bg-[#F9FAFB] py-20 px-6">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-blue-600 font-bold tracking-wide uppercase text-sm mb-3">
            Pricing Plans
          </h2>
          <h1 className="text-4xl md:text-5xl font-extrabold text-gray-950 mb-4">
            Choose the right plan for your workflow
          </h1>
          <p className="text-gray-500 text-lg max-w-2xl mx-auto font-medium">
            Start free. Upgrade when you need more creative power.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          <PlanCard
            title="Free"
            price="$0"
            period="/forever"
            features={[
              "Essential Image Tools",
              "Essential PDF Tools",
              "Video & Audio Utilities",
              "Free Utility Tools",
              "Browser-Based Processing"
            ]}
            current={!loading && userPlan === "free"}
            buttonText={loading ? "Checking plan..." : userPlan === "free" ? "Current Plan" : "Free Access"}
          />

          <div className="bg-white p-8 rounded-[32px] border-2 border-blue-600 shadow-xl shadow-blue-100/50 flex flex-col relative md:-translate-y-4">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-blue-600 text-white px-4 py-1 rounded-full text-xs font-bold flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> MOST POPULAR
            </div>
            <div className="mb-8">
              <h3 className="text-xl font-bold text-gray-900 mb-2 flex items-center gap-2">
                Pro <Crown className="w-5 h-5 text-yellow-500" />
              </h3>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-extrabold text-gray-950">$7</span>
                <span className="text-gray-500 font-medium">/month</span>
              </div>
            </div>
            <FeatureList features={[
              "Everything in Free",
              "AI Tools Access (credit-based)",
              "Batch Processing",
              "Advanced Processing",
              "Ad-Free Experience",
              "Priority Support"
            ]} />
            {loading ? (
              <button disabled className="w-full py-4 px-6 bg-gray-100 text-gray-400 font-bold rounded-2xl cursor-wait">
                Checking plan...
              </button>
            ) : userPlan === "pro" || userPlan === "studio" ? (
              <button disabled className="w-full py-4 px-6 bg-green-50 text-green-600 font-bold rounded-2xl border border-green-200">
                Active Plan
              </button>
            ) : (
              <SubscribeButton plan="pro" />
            )}
          </div>

          <div className="bg-white p-8 rounded-[32px] border border-gray-100 shadow-sm flex flex-col">
            <div className="mb-8">
              <h3 className="text-xl font-bold text-gray-900 mb-2 flex items-center gap-2">
                <Layers3 className="w-5 h-5 text-indigo-500" /> Studio
              </h3>
              <div className="text-3xl font-extrabold text-gray-950">
                Coming soon
              </div>
              <p className="text-gray-500 text-sm mt-2">
                For teams and advanced creative workflows.
              </p>
            </div>
            <FeatureList features={[
              "Everything in Pro",
              "Studio Workspace",
              "Team Collaboration",
              "Shared AI Credits",
              "Advanced Team Controls"
            ]} />
            <button disabled className="w-full py-4 px-6 bg-gray-100 text-gray-400 font-bold rounded-2xl cursor-not-allowed mt-auto">
              Coming Soon
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function PlanCard({ title, price, period, features, current, buttonText }) {
  return (
    <div className="bg-white p-8 rounded-[32px] border border-gray-100 shadow-sm flex flex-col">
      <div className="mb-8">
        <h3 className="text-xl font-bold text-gray-900 mb-2">{title}</h3>
        <div className="flex items-baseline gap-1">
          <span className="text-4xl font-extrabold text-gray-950">{price}</span>
          <span className="text-gray-500 font-medium">{period}</span>
        </div>
      </div>
      <FeatureList features={features} />
      <button disabled className="w-full py-4 px-6 bg-gray-100 text-gray-400 font-bold rounded-2xl cursor-not-allowed mt-auto">
        {buttonText}
      </button>
    </div>
  );
}

function FeatureList({ features }) {
  return (
    <ul className="space-y-4 mb-10 flex-grow">
      {features.map((feature) => (
        <li key={feature} className="flex items-start gap-3">
          <div className="mt-1 p-0.5 rounded-full bg-green-100 text-green-600">
            <Check className="w-3.5 h-3.5" />
          </div>
          <span className="text-gray-600 font-medium text-sm">{feature}</span>
        </li>
      ))}
    </ul>
  );
}

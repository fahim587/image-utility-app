import React from "react";
import { Link } from "react-router-dom";
import { XCircle, ArrowLeft } from "lucide-react";

export default function PaymentCancel() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F9FAFB] p-6">
      <div className="max-w-[500px] w-full bg-white p-10 rounded-[32px] shadow-xl text-center border border-gray-100">
        <XCircle className="w-16 h-16 text-amber-500 mx-auto mb-6" />

        <h1 className="text-2xl font-extrabold text-gray-900 mb-3">
          Payment Cancelled
        </h1>

        <p className="text-gray-500 mb-8">
          Your checkout was cancelled. You have not been charged through this
          cancelled checkout. You can return and try again whenever you are ready.
        </p>

        <Link
          to="/pricing"
          className="w-full inline-flex items-center justify-center gap-2 bg-blue-600 text-white font-bold py-4 rounded-2xl hover:bg-blue-700 transition"
        >
          <ArrowLeft className="w-5 h-5" />
          Return to Pricing
        </Link>
      </div>
    </div>
  );
}

import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle2, ArrowRight, Sparkles, PartyPopper, Clock3 } from "lucide-react";
import { motion } from "framer-motion";
import axios from "axios";
import toast from "react-hot-toast";
import { useAuth } from "./AuthContext";

export default function PaymentSuccess() {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const navigate = useNavigate();

  const { token, loading: authLoading, refetchUser } = useAuth();

  const [status, setStatus] = useState("checking");
  const [paymentType, setPaymentType] = useState("subscription");
  const [purchasedCredits, setPurchasedCredits] = useState(0);

  useEffect(() => {
    if (authLoading) return;

    if (!sessionId) {
      toast.error("Payment session ID is missing.");
      navigate("/pricing", { replace: true });
      return;
    }

    if (!token) {
      toast.error("Please log in with the account used for checkout.");
      navigate("/login", { replace: true });
      return;
    }

    let cancelled = false;

    const verifyPayment = async () => {
      setStatus("checking");

      const apiUrl = import.meta.env.VITE_API_URL || "";

      for (let attempt = 0; attempt < 8; attempt++) {
        if (cancelled) return;

        try {
          const response = await axios.post(
            `${apiUrl}/api/payment/verify-payment`,
            { sessionId },
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
              timeout: 20000,
            }
          );

          if (cancelled) return;

          if (
            response.data?.purchaseType === "credit_topup" &&
            response.data?.success === true &&
            response.data?.webhookConfirmed === true
          ) {
            await refetchUser();

            if (cancelled) return;

            setPaymentType("credit_topup");
            setPurchasedCredits(Number(response.data.credits || 0));
            setStatus("success");
            toast.success("AI credits added to your account!");
            return;
          }

          if (
            response.data?.webhookConfirmed === true &&
            response.data?.plan === "pro"
          ) {
            await refetchUser();

            if (cancelled) return;

            setPaymentType("subscription");
            setStatus("success");
            toast.success("Your Pro subscription is now active!");
            return;
          }

          if (response.data?.success === false &&
              response.data?.pendingWebhook !== true) {
            setStatus("error");
            toast.error(
              response.data?.error ||
              "The checkout session could not be verified."
            );
            return;
          }

          if (response.data?.success === false) {
            setStatus("error");
            toast.error("The checkout session could not be verified.");
            return;
          }
        } catch (error) {
          if (cancelled) return;

          const statusCode = error.response?.status;

          if (statusCode === 401 || statusCode === 403 || statusCode === 404) {
            setStatus("error");
            toast.error(
              error.response?.data?.error ||
              "Unable to verify this payment for your account."
            );
            return;
          }

          console.error("Payment verification attempt failed:", error.message);
        }

        if (attempt < 7) {
          await new Promise((resolve) => setTimeout(resolve, 2500));
        }
      }

      if (!cancelled) {
        setStatus("pending");
        toast("Payment received. Subscription confirmation is still processing.");
      }
    };

    verifyPayment();

    return () => {
      cancelled = true;
    };
  }, [sessionId, token, authLoading, navigate, refetchUser]);

  if (status === "checking") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white p-6">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full mb-4"
        />
        <p className="text-gray-600 font-medium">
          Verifying your payment...
        </p>
        <p className="text-gray-400 text-sm mt-2">
          Please do not close this page.
        </p>
      </div>
    );
  }

  if (status === "pending") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F9FAFB] p-6">
        <div className="max-w-[500px] w-full bg-white p-10 rounded-[32px] shadow-xl text-center border border-gray-100">
          <Clock3 className="w-16 h-16 text-amber-500 mx-auto mb-6" />
          <h1 className="text-2xl font-extrabold text-gray-900 mb-3">
            Confirmation Processing
          </h1>
          <p className="text-gray-500 mb-8">
            Your checkout was received. Subscription activation is still being
            confirmed. Your account will update after confirmation.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="w-full bg-blue-600 text-white font-bold py-4 rounded-2xl"
          >
            Check Again
          </button>
          <button
            onClick={() => navigate("/dashboard")}
            className="w-full text-blue-600 font-semibold py-4"
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F9FAFB] p-6">
        <div className="max-w-[500px] w-full bg-white p-10 rounded-[32px] shadow-xl text-center border border-gray-100">
          <h1 className="text-2xl font-extrabold text-gray-900 mb-3">
            Verification Unsuccessful
          </h1>
          <p className="text-gray-500 mb-8">
            We could not confirm this checkout. Please sign in with the
            purchasing account or contact support if you were charged.
          </p>
          <button
            onClick={() => navigate("/dashboard")}
            className="w-full bg-blue-600 text-white font-bold py-4 rounded-2xl"
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F9FAFB] p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-[500px] w-full bg-white p-10 rounded-[40px] shadow-2xl shadow-blue-100 text-center border border-gray-100"
      >
        <div className="flex justify-center mb-6">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 200, damping: 10 }}
            className="bg-green-100 p-5 rounded-full"
          >
            <CheckCircle2 className="w-16 h-16 text-green-600" />
          </motion.div>
        </div>

        <h1 className="text-3xl font-extrabold text-gray-900 mb-2 flex items-center justify-center gap-2">
          Payment Successful <PartyPopper className="text-yellow-500" />
        </h1>

        <p className="text-gray-500 font-medium mb-8">
          {paymentType === "credit_topup"
            ? `${purchasedCredits.toLocaleString()} AI credits have been added to your account. You can now use them across eligible GOOGIZ tools.`
            : "Your Pro subscription is active. You can now access your available Pro features."}
        </p>

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => navigate("/dashboard")}
          className="w-full bg-blue-600 text-white font-bold py-4 rounded-2xl shadow-lg shadow-blue-200 flex items-center justify-center gap-2"
        >
          Go to Dashboard <ArrowRight className="w-5 h-5" />
        </motion.button>

        <div className="flex items-center justify-center gap-2 text-sm text-blue-600 font-bold py-5">
          <Sparkles className="w-4 h-4" /> {paymentType === "credit_topup" ? "Enjoy your AI credits" : "Enjoy your Pro access"}
        </div>

        <div className="mt-4 pt-6 border-t border-gray-50 text-xs text-gray-400">
          Order ID: {sessionId?.substring(0, 20)}...
        </div>
      </motion.div>
    </div>
  );
}

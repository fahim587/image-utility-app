import axios from "axios";

export default function SubscribeButton({ plan = "pro" }) {
  const handlePayment = async () => {
    try {
      const token = localStorage.getItem("token");

      if (!token) {
        alert("Please login first to subscribe.");
        window.location.href = "/login";
        return;
      }

      const apiUrl = import.meta.env.VITE_API_URL || "";
      const res = await axios.post(
        `${apiUrl}/api/payment/create-checkout-session`,
        { plan },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data?.url) {
        window.location.href = res.data.url;
        return;
      }

      alert("Checkout could not be started. Please try again.");
    } catch (err) {
      console.error("Payment error:", err.response?.data || err.message);
      alert(
        err.response?.data?.error ||
        "Payment could not be started. Please try again."
      );
    }
  };

  return (
    <button
      type="button"
      className="w-full bg-blue-600 text-white font-bold py-4 px-6 rounded-2xl hover:bg-blue-700 transition shadow-lg shadow-blue-200"
      onClick={handlePayment}
    >
      Upgrade to Pro
    </button>
  );
}

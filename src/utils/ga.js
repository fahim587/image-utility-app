// src/utils/ga.js
const GA_ID = "G-V72LCK48ZK";

export function isProductionAnalyticsAllowed() {
  if (typeof window === "undefined") return false;
  if (import.meta.env.DEV) return false;

  const host = window.location.hostname;
  const isLocal =
    host === "localhost" ||
    host === "127.0.0.1" ||
    host.endsWith(".local");

  return !isLocal && (host === "googiz.com" || host.endsWith(".googiz.com"));
}

export function initGA() {
  if (!isProductionAnalyticsAllowed()) return;
  if (window.__gaLoaded) return;

  window.__gaLoaded = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(script);

  window.gtag("js", new Date());
  window.gtag("config", GA_ID);
}
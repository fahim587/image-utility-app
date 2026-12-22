import { useEffect } from "react";

export const SITE_URL = "https://www.googiz.com";

function setMeta(attr, key, value) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", value);
}

export default function useSeo({ title, description, path, jsonLd }) {
  const serializedLd = JSON.stringify(jsonLd || []);

  useEffect(() => {
    const cleanPath = path?.startsWith("/") ? path : `/${path || ""}`;
    const canonicalUrl = `${SITE_URL}${cleanPath}`;

    document.title = title;
    setMeta("name", "description", description);
    setMeta("name", "robots", "index, follow, max-image-preview:large");
    setMeta("property", "og:site_name", "GOOGIZ");
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", description);
    setMeta("property", "og:type", "website");
    setMeta("property", "og:url", canonicalUrl);
    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", description);

    let link = document.head.querySelector('link[rel="canonical"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "canonical";
      document.head.appendChild(link);
    }
    link.href = canonicalUrl;

    document.head.querySelectorAll('script[data-seo="page"]').forEach((n) => n.remove());
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.dataset.seo = "page";
    script.textContent = serializedLd;
    document.head.appendChild(script);

    return () => script.remove();
  }, [title, description, path, serializedLd]);
}
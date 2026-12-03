"use client";

import { useState } from "react";
import { Link2, Check } from "lucide-react";

export default function ShareButton() {
  const [copied, setCopied] = useState(false);

  const share = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (navigator.share) {
        await navigator.share({ title: "몽골 여행 준비물 체크리스트", url });
        return;
      }
    } catch {
      /* user cancelled share sheet — fall through to copy */
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore */
    }
  };

  return (
    <button className="share-btn" onClick={share}>
      {copied ? <Check size={16} strokeWidth={2.6} /> : <Link2 size={16} strokeWidth={2.2} />}
      {copied ? "링크 복사됨!" : "링크 공유하기"}
    </button>
  );
}

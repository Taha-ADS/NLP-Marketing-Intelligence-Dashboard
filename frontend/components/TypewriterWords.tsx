"use client";

import { useEffect, useRef, useState } from "react";

const WORDS = [
  "Customer Reviews",
  "Support Tickets",
  "Survey Responses",
  "User Feedback",
  "App Store Reviews",
  "Social Media Comments",
  "Product Feedback",
  "NPS Responses",
];

export default function TypewriterWords() {
  const [wordIdx, setWordIdx] = useState(0);
  const [displayed, setDisplayed] = useState("");
  const [deleting, setDeleting] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const current = WORDS[wordIdx];
    if (!deleting && displayed === current) {
      timeout.current = setTimeout(() => setDeleting(true), 1800);
    } else if (deleting && displayed === "") {
      setDeleting(false);
      setWordIdx(i => (i + 1) % WORDS.length);
    } else {
      const speed = deleting ? 40 : 80;
      timeout.current = setTimeout(() => {
        setDisplayed(d => deleting ? d.slice(0, -1) : current.slice(0, d.length + 1));
      }, speed);
    }
    return () => { if (timeout.current) clearTimeout(timeout.current); };
  }, [displayed, deleting, wordIdx]);

  return (
    <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-pink-500">
      {displayed}
      <span className="animate-pulse text-violet-400">|</span>
    </span>
  );
}

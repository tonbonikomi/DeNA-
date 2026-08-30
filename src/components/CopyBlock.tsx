"use client";

import { useEffect, useRef, useState } from "react";

type CopyState = "idle" | "copied" | "manual";

interface CopyBlockProps {
  label: string;
  text: string;
}

/**
 * そのまま送れる文面を出す箱。
 *
 * navigator.clipboard は HTTPS か localhost でしか使えないので、
 * 使えない環境では「長押しでコピー」に切り替えて、テキストを全選択可能にする。
 */
export function CopyBlock({ label, text }: CopyBlockProps) {
  const [state, setState] = useState<CopyState>("idle");
  const [syncedText, setSyncedText] = useState(text);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  // 文面が差し替わったらラベルを初期状態に戻す。
  // 前の生成結果に対する「コピーしました」が、新しい文面の上に残らないように。
  if (syncedText !== text) {
    setSyncedText(text);
    setState("idle");
  }

  const flash = (next: CopyState) => {
    setState(next);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setState("idle"), 1600);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      flash("copied");
    } catch {
      flash("manual");
    }
  };

  const buttonLabel =
    state === "copied"
      ? "コピーしました"
      : state === "manual"
        ? "長押しでコピー"
        : "コピー";

  return (
    <div className="card overflow-hidden">
      <div className="card-header">
        <span className="text-xs font-bold text-sub">{label}</span>
        <button
          type="button"
          onClick={copy}
          className={`btn ${state === "copied" ? "bg-green-pale" : ""}`}
        >
          {buttonLabel}
        </button>
      </div>
      <p
        className="px-4 py-3 text-[13px] leading-[1.9] whitespace-pre-wrap select-all"
        data-testid="copy-text"
      >
        {text}
      </p>
      <span aria-live="polite" className="sr-only">
        {state === "copied" ? "コピーしました" : ""}
      </span>
    </div>
  );
}

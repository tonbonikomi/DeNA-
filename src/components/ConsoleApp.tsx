"use client";

import { useMemo, useState } from "react";

import { ConsultationPanel } from "@/components/ConsultationPanel";
import { NewConsultationForm } from "@/components/NewConsultationForm";
import { StatusBadge } from "@/components/StatusBadge";
import type { ConsultationDTO } from "@/lib/dto";
import {
  CONSULTATION_STATUSES,
  STATUS_LABELS,
  type ConsultationStatus,
} from "@/lib/schemas";

type Filter = ConsultationStatus | "ALL";

const FILTERS: Filter[] = ["ALL", ...CONSULTATION_STATUSES];

interface ConsoleAppProps {
  initialConsultations: ConsultationDTO[];
  companyCount: number;
}

export function ConsoleApp({
  initialConsultations,
  companyCount,
}: ConsoleAppProps) {
  const [consultations, setConsultations] =
    useState<ConsultationDTO[]>(initialConsultations);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialConsultations[0]?.id ?? null,
  );
  const [filter, setFilter] = useState<Filter>("ALL");

  const visible = useMemo(
    () =>
      filter === "ALL"
        ? consultations
        : consultations.filter((item) => item.status === filter),
    [consultations, filter],
  );

  const selected =
    consultations.find((item) => item.id === selectedId) ?? null;

  const upsert = (updated: ConsultationDTO) => {
    setConsultations((current) => {
      const index = current.findIndex((item) => item.id === updated.id);
      if (index === -1) return [updated, ...current];
      const next = [...current];
      next[index] = updated;
      return next;
    });
  };

  const handleCreated = (created: ConsultationDTO) => {
    upsert(created);
    setSelectedId(created.id);
    setFilter("ALL");
  };

  const handleDeleted = (id: string) => {
    setConsultations((current) => {
      const next = current.filter((item) => item.id !== id);
      setSelectedId((currentId) =>
        currentId === id ? (next[0]?.id ?? null) : currentId,
      );
      return next;
    });
  };

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[300px_minmax(0,1fr)]">
      <aside className="flex flex-col gap-3">
        <h2 className="section-label">届いている「ちょっと興味ある」</h2>

        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((value) => {
            const count =
              value === "ALL"
                ? consultations.length
                : consultations.filter((item) => item.status === value).length;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                aria-pressed={filter === value}
                className={`chip border px-2.5 py-1 transition-colors ${
                  filter === value
                    ? "border-green bg-green-pale text-green-dark"
                    : "border-line bg-panel text-sub hover:bg-panel-muted"
                }`}
              >
                {value === "ALL" ? "すべて" : STATUS_LABELS[value]} {count}
              </button>
            );
          })}
        </div>

        <ul className="flex flex-col gap-2">
          {visible.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => setSelectedId(item.id)}
                aria-current={item.id === selectedId}
                className={`w-full rounded-xl border p-3 text-left transition-colors ${
                  item.id === selectedId
                    ? "border-green bg-green-pale"
                    : "border-line bg-panel hover:bg-panel-muted"
                }`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-bold">{item.studentName}</span>
                  <StatusBadge status={item.status} />
                </span>
                <span className="mt-0.5 block text-[11px] text-sub">
                  {item.studentMeta || "メタ情報なし"}
                </span>
                {item.dmText ? (
                  <span className="mt-1 block truncate text-[11px] text-sub">
                    {item.dmText}
                  </span>
                ) : null}
              </button>
            </li>
          ))}
          {visible.length === 0 ? (
            <li className="rounded-xl border border-dashed border-line px-3 py-6 text-center text-xs text-sub">
              このステータスの相談はありません
            </li>
          ) : null}
        </ul>

        <NewConsultationForm onCreated={handleCreated} />
      </aside>

      <main>
        {selected ? (
          <ConsultationPanel
            key={selected.id}
            consultation={selected}
            onUpdated={upsert}
            onDeleted={handleDeleted}
            companyCount={companyCount}
          />
        ) : (
          <p className="card p-8 text-center text-sm text-sub">
            相談を選ぶか、左下から新しく追加してください。
          </p>
        )}
      </main>
    </div>
  );
}

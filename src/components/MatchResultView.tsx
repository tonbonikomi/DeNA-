"use client";

import { CopyBlock } from "@/components/CopyBlock";
import type { MatchDTO } from "@/lib/dto";
import { buildBasicsMessage } from "@/lib/format";

interface MatchResultViewProps {
  match: MatchDTO;
  studentName: string;
}

export function MatchResultView({ match, studentName }: MatchResultViewProps) {
  const basicsMessage = buildBasicsMessage(match.basics);

  return (
    <div className="flex flex-col gap-3">
      <section className="rounded-2xl border-2 border-green bg-panel p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-lg font-black">{match.company.name}</h3>
          <span className="chip bg-green-pale text-green-dark">
            候補はこの1社だけ
          </span>
        </div>
        <p className="mt-1.5 font-mono text-xs text-sub">
          {match.company.area} ｜ {match.company.work} ｜ {match.company.hours} ｜{" "}
          {match.company.wage}
        </p>
        <p className="mt-3 text-[13px] leading-relaxed">
          <span className="font-bold text-green-dark">選定理由: </span>
          {match.reason}
        </p>
        {match.caution ? (
          <p className="mt-2 text-xs text-sub">⚠ {match.caution}</p>
        ) : null}
      </section>

      <CopyBlock
        label={`${studentName}さんへのDM返信(そのまま送れる)`}
        text={match.dmReply}
      />

      {match.basics.length > 0 ? (
        <section className="card overflow-hidden">
          <div className="card-header">
            <div>
              <h3 className="text-[13px] font-bold">
                「そもそもインターンって何?」に先回り
              </h3>
              <p className="text-[11px] text-sub">
                聞かれる前に、この学生に合わせた基礎だけ送っておく
              </p>
            </div>
          </div>
          <dl className="px-4 py-1">
            {match.basics.map((basic, index) => (
              <div
                key={`${basic.q}-${index}`}
                className={`py-2.5 ${
                  index < match.basics.length - 1 ? "border-b border-dashed border-line" : ""
                }`}
              >
                <dt className="text-[13px] font-bold text-green-dark">
                  Q. {basic.q}
                </dt>
                <dd className="mt-1 text-[13px] leading-relaxed">{basic.a}</dd>
              </div>
            ))}
          </dl>
          <div className="px-4 pb-4">
            <CopyBlock label="DMで送る用の文面" text={basicsMessage} />
          </div>
        </section>
      ) : null}

      {match.slots.length > 0 ? (
        <p className="px-1 text-[11.5px] leading-relaxed text-sub">
          日程候補 {match.slots.join(" / ")} を含めて生成しています。
          送ったらステータスを「送信済み」に進めてください。
          学生側がしたことは「ちょっと興味ある」と送ってきた、それだけです。
        </p>
      ) : null}
    </div>
  );
}

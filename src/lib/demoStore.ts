import { DEMO_SENPAIS, type DemoSenpai } from "./demoData";
import { connectionLabel, type SenpaiListItemDTO } from "./dto";
import {
  DEGREE_NONE,
  buildAdjacency,
  connectionBetween,
  normalizePersonKey,
  parseNameList,
  type Connection,
  type Edge,
} from "./graph";
import { nextSlots } from "./slots";
import type { ApplicationStatus } from "./schemas";
import { sharedTraits } from "./traits";

/**
 * GitHub Pages 用の、ブラウザの中だけで完結する保存先。
 *
 * サーバーが無いので、見ている人のブラウザが1つの世界になる。
 * つまり他の人の申し込みは見えないし、こちらの申し込みも届かない。
 * 一周ぶんの流れを触って確かめるためのもので、実運用はサーバー版のほう。
 */

const STORAGE_KEY = "senpai-matcher:demo:v1";

export interface DemoJunior {
  name: string;
  university: string;
  faculty: string;
  grade: string;
  circle: string;
  baito: string;
  freeTime: string;
  wantToKnow: string;
  /** カンマ区切りの自由入力。つながりの計算に使う。 */
  friends: string;
}

export interface DemoApplication {
  id: string;
  senpaiId: string;
  wantToKnow: string;
  giveBack: string;
  status: ApplicationStatus;
  slots: string[];
  chosenSlot: string;
  senpaiReply: string;
  createdAt: string;
}

export interface DemoState {
  junior: DemoJunior | null;
  applications: DemoApplication[];
  /** 承認して減った残り枠。senpai.id → 残り人数。 */
  capacity: Record<string, number>;
}

export const EMPTY_STATE: DemoState = {
  junior: null,
  applications: [],
  capacity: {},
};

/**
 * 保存された状態を読む。
 *
 * 壊れた値・古い形が入っていても、デモが開かなくなるより初期状態に
 * 戻ったほうがましなので、読めなければ黙って捨てる。
 */
export function loadState(): DemoState {
  if (typeof window === "undefined") return EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw) as Partial<DemoState>;
    return {
      junior: parsed.junior ?? null,
      applications: Array.isArray(parsed.applications) ? parsed.applications : [],
      capacity:
        typeof parsed.capacity === "object" && parsed.capacity !== null
          ? parsed.capacity
          : {},
    };
  } catch {
    return EMPTY_STATE;
  }
}

export function saveState(state: DemoState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // プライベートウィンドウなどで書けないことがある。
    // 保存できなくても、その場の操作は続けられるようにする。
  }
}

/* ------------------------------------------------------------------ */
/* useSyncExternalStore 用の入り口                                      */
/* ------------------------------------------------------------------ */

/**
 * 読み込み済みの状態。`getSnapshot` は同じ内容なら同じ参照を返す必要が
 * あるので(でないと React が無限に再描画する)、ここで持つ。
 */
let cache: DemoState | null = null;
const listeners = new Set<() => void>();

export function subscribeToState(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getStateSnapshot(): DemoState {
  cache ??= loadState();
  return cache;
}

/**
 * ビルド時のプリレンダーには localStorage が無い。
 * 空の状態を返しておき、ハイドレーション直後に本物へ差し替えさせる。
 */
export function getServerStateSnapshot(): DemoState {
  return EMPTY_STATE;
}

function publish(next: DemoState): void {
  cache = next;
  for (const listener of listeners) listener();
}

/** 状態を書き換えて保存し、購読している画面に知らせる。 */
export function commitState(next: DemoState): void {
  saveState(next);
  publish(next);
}

/** 最初から触り直す。 */
export function resetState(): void {
  clearState();
  publish(EMPTY_STATE);
}

export function clearState(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // 同上。
  }
}

/** 残り枠。承認するたびに減る。 */
export function capacityOf(senpai: DemoSenpai, state: DemoState): number {
  const overridden = state.capacity[senpai.id];
  return typeof overridden === "number" ? overridden : senpai.capacity;
}

/**
 * 友達グラフ。名前しか無いので、正規化キーをそのままノードIDとして使う。
 * サーバー版の Person テーブルに相当する。
 */
function buildEdges(junior: DemoJunior | null): Edge[] {
  const edges: Edge[] = [];

  const link = (a: string, b: string) => {
    const aId = normalizePersonKey(a);
    const bId = normalizePersonKey(b);
    if (aId && bId && aId !== bId) edges.push({ aId, bId });
  };

  for (const senpai of DEMO_SENPAIS) {
    for (const friend of senpai.friends) link(senpai.name, friend);
  }
  if (junior) {
    for (const friend of parseNameList(junior.friends)) link(junior.name, friend);
  }

  return edges;
}

/**
 * 後輩から見た先輩一覧。サーバー版の `loadSenpaiList` と同じ形を返すので、
 * 画面側のコンポーネントはそのまま使い回せる。
 */
export function buildDemoList(state: DemoState): SenpaiListItemDTO[] {
  const junior = state.junior;
  const adjacency = buildAdjacency(buildEdges(junior));
  const juniorId = junior ? normalizePersonKey(junior.name) : "";

  const applied = new Map(
    state.applications.map((application) => [
      application.senpaiId,
      application.status,
    ]),
  );

  const profile = junior ?? {
    university: "",
    faculty: "",
    grade: "",
    circle: "",
    baito: "",
  };

  return DEMO_SENPAIS.filter((senpai) => {
    // 自分自身は出さない。名前がぶつかったときだけ効く。
    if (juniorId && normalizePersonKey(senpai.name) === juniorId) return false;
    return senpai.accepting && capacityOf(senpai, state) > 0;
  }).map((senpai) => {
    const connection: Connection = juniorId
      ? connectionBetween(adjacency, juniorId, normalizePersonKey(senpai.name))
      : { degree: DEGREE_NONE, mutualIds: [] };
    const mutuals = connection.mutualIds.map(displayName);

    return {
      senpai: { ...senpai, capacity: capacityOf(senpai, state) },
      traits: sharedTraits(profile, senpai),
      mutuals,
      degree: connection.degree,
      connection: connectionLabel(connection.degree, mutuals),
      // 並び替えは buildSenpaiList が上書きする。
      score: 0,
      appliedStatus: applied.get(senpai.id) ?? null,
    };
  });
}

/**
 * 正規化キーから表示名に戻す。
 * 元の表記を持っている先輩・後輩を先に探し、無ければキーをそのまま出す。
 */
function displayName(key: string): string {
  const senpai = DEMO_SENPAIS.find((s) => normalizePersonKey(s.name) === key);
  return senpai ? senpai.name : key;
}

/** 申し込む。サーバー版と同じく、この時点で日程候補を確定させる。 */
export function applyToSenpai(
  state: DemoState,
  input: { senpaiId: string; wantToKnow: string; giveBack: string },
): DemoState {
  if (state.applications.some((a) => a.senpaiId === input.senpaiId)) {
    throw new Error("この先輩にはすでに申し込み済みです。");
  }

  const application: DemoApplication = {
    id: `demo-${Date.now()}-${input.senpaiId}`,
    senpaiId: input.senpaiId,
    wantToKnow: input.wantToKnow,
    giveBack: input.giveBack,
    status: "PENDING",
    slots: nextSlots({ count: 4 }),
    chosenSlot: "",
    senpaiReply: "",
    createdAt: new Date().toISOString(),
  };

  return { ...state, applications: [application, ...state.applications] };
}

/** 先輩側の返事。承認したときだけ残り枠を1つ減らす。 */
export function decideApplication(
  state: DemoState,
  input: {
    id: string;
    status: Extract<ApplicationStatus, "ACCEPTED" | "DECLINED" | "MET">;
    chosenSlot?: string;
    senpaiReply?: string;
  },
): DemoState {
  const target = state.applications.find((a) => a.id === input.id);
  if (!target) throw new Error("申し込みが見つかりませんでした。");
  if (input.status === "ACCEPTED" && !input.chosenSlot) {
    throw new Error("承認するときは日程を1つ選んでください。");
  }
  if (input.status === "MET" && target.status !== "ACCEPTED") {
    throw new Error("承認していない申し込みは面談済みにできません。");
  }

  const capacity = { ...state.capacity };
  if (input.status === "ACCEPTED") {
    const senpai = DEMO_SENPAIS.find((s) => s.id === target.senpaiId);
    if (senpai) {
      capacity[senpai.id] = Math.max(0, capacityOf(senpai, state) - 1);
    }
  }

  return {
    ...state,
    capacity,
    applications: state.applications.map((application) =>
      application.id === input.id
        ? {
            ...application,
            status: input.status,
            chosenSlot: input.chosenSlot ?? application.chosenSlot,
            senpaiReply: input.senpaiReply ?? application.senpaiReply,
          }
        : application,
    ),
  };
}

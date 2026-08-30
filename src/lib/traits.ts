/**
 * 共通点バッジ。「自分と属性の近い人＝信頼できる人」を、
 * AI の感想ではなくサーバー側の事実として出すための層。
 *
 * ここを AI に書かせると、それらしいが根拠のない共通点が混ざる。
 * バッジは必ずこの純粋関数が作り、AI にはその結果を渡すだけにしている。
 */

export interface TraitProfile {
  university: string;
  faculty: string;
  grade: string;
  circle: string;
  baito: string;
}

/** 比較用の正規化。全角/半角と大小文字の揺れだけを潰す。 */
function normalize(value: string): string {
  return value.normalize("NFKC").replace(/[\s　]+/g, "").toLowerCase();
}

/**
 * 自由入力どうしが同じものを指していそうか。
 *
 * 「テニサー」「テニスサークル 週2」のように、片方がもう片方の一部として
 * 現れるのが実際の書かれ方なので、包含で判定する。2文字未満は
 * たまたま一致しやすいので見ない。
 */
export function looselyMatches(a: string, b: string): boolean {
  const left = normalize(a);
  const right = normalize(b);
  if (left.length < 2 || right.length < 2) return false;
  return left.includes(right) || right.includes(left);
}

/** 「3回生」「B3」「3年」から学年の数字だけを取り出す。 */
export function gradeNumber(value: string): number | null {
  const match = value.normalize("NFKC").match(/[1-9]/);
  if (!match) return null;
  return Number(match[0]);
}

/**
 * 後輩と先輩の共通点を、後輩に見せる順(効く順)で返す。
 *
 * 学部 → サークル → バイト → 大学 → 学年、の順にしているのは、
 * 「話が通じそう」と感じる強さの順。同じ軸は1つしか出さない。
 */
export function sharedTraits(junior: TraitProfile, senpai: TraitProfile): string[] {
  const badges: string[] = [];

  if (looselyMatches(junior.faculty, senpai.faculty)) {
    badges.push(`同じ${senpai.faculty.trim()}`);
  }
  if (looselyMatches(junior.circle, senpai.circle)) {
    badges.push("サークルが同じ系統");
  }
  if (looselyMatches(junior.baito, senpai.baito)) {
    badges.push("バイトが同じ系統");
  }
  if (looselyMatches(junior.university, senpai.university)) {
    badges.push(`同じ${senpai.university.trim()}`);
  }

  const juniorGrade = gradeNumber(junior.grade);
  const senpaiGrade = gradeNumber(senpai.grade);
  if (juniorGrade !== null && senpaiGrade !== null) {
    const diff = senpaiGrade - juniorGrade;
    if (diff === 0) badges.push("同学年");
    else if (diff > 0 && diff <= 2) badges.push(`${diff}コ上`);
  }

  return badges;
}

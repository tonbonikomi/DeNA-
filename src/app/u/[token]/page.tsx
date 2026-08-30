import { notFound } from "next/navigation";

import { SenpaiList } from "@/components/SenpaiList";
import { SetupRequired } from "@/components/SetupRequired";
import { loadOrNullIfNotSetUp, prisma } from "@/lib/db";
import { juniorInclude, toJuniorDTO } from "@/lib/dto";
import { tokenSchema } from "@/lib/schemas";
import { loadSenpaiList } from "@/lib/senpais";

export const dynamic = "force-dynamic";
// 後輩の属性と申し込み内容が載る。検索に出さない。
export const metadata = { robots: { index: false, follow: false } };

export default async function MyPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const parsed = tokenSchema.safeParse((await params).token);
  if (!parsed.success) notFound();

  // findUnique も「見つからない」で null を返すので、セットアップ漏れと
  // 区別できるようにオブジェクトで包んでから取り出す。
  const loaded = await loadOrNullIfNotSetUp(async () => ({
    junior: await prisma.junior.findUnique({
      where: { token: parsed.data },
      include: juniorInclude,
    }),
  }));

  if (loaded === null) return <SetupRequired />;
  const { junior } = loaded;
  if (!junior) notFound();

  const items = await loadSenpaiList(junior);

  return <SenpaiList junior={toJuniorDTO(junior)} items={items} />;
}

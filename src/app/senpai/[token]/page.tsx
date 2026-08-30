import { notFound } from "next/navigation";

import { SenpaiInbox } from "@/components/SenpaiInbox";
import { SetupRequired } from "@/components/SetupRequired";
import { loadOrNullIfNotSetUp, prisma } from "@/lib/db";
import { senpaiInboxInclude, toApplicationDTO, toSenpaiDTO } from "@/lib/dto";
import { tokenSchema } from "@/lib/schemas";

export const dynamic = "force-dynamic";
// 後輩の申し込み内容が載る。検索に出さない。
export const metadata = { robots: { index: false, follow: false } };

export default async function SenpaiInboxPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const parsed = tokenSchema.safeParse((await params).token);
  if (!parsed.success) notFound();

  // findUnique も「見つからない」で null を返すので、セットアップ漏れと
  // 区別できるようにオブジェクトで包んでから取り出す。
  const loaded = await loadOrNullIfNotSetUp(async () => ({
    senpai: await prisma.senpai.findUnique({
      where: { token: parsed.data },
      include: senpaiInboxInclude,
    }),
  }));

  if (loaded === null) return <SetupRequired />;
  const { senpai } = loaded;
  if (!senpai) notFound();

  return (
    <SenpaiInbox
      token={parsed.data}
      initialSenpai={toSenpaiDTO(senpai)}
      initialApplications={senpai.applications.map((application) =>
        toApplicationDTO(application, { includeFrom: true }),
      )}
    />
  );
}

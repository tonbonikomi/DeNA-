import { ConsoleApp } from "@/components/ConsoleApp";
import { SetupRequired } from "@/components/SetupRequired";
import { loadOrNullIfNotSetUp, prisma } from "@/lib/db";
import { consultationInclude, toConsultationDTO } from "@/lib/dto";

// 相談の状態は常に最新を見たいので、ページはリクエストごとに描く。
export const dynamic = "force-dynamic";

export default async function ConsolePage() {
  const data = await loadOrNullIfNotSetUp(() =>
    Promise.all([
      prisma.consultation.findMany({
        include: consultationInclude,
        orderBy: { updatedAt: "desc" },
        take: 200,
      }),
      prisma.company.count({ where: { active: true } }),
    ]),
  );

  // 初回起動で `npm run setup` を忘れたときは、素の Prisma エラーではなく手順を出す。
  if (!data) return <SetupRequired />;

  const [consultations, companyCount] = data;
  return (
    <ConsoleApp
      initialConsultations={consultations.map(toConsultationDTO)}
      companyCount={companyCount}
    />
  );
}

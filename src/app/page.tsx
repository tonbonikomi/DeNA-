import { ConsoleApp } from "@/components/ConsoleApp";
import { prisma } from "@/lib/db";
import { consultationInclude, toConsultationDTO } from "@/lib/dto";

// 相談の状態は常に最新を見たいので、ページはリクエストごとに描く。
export const dynamic = "force-dynamic";

export default async function ConsolePage() {
  const [consultations, companyCount] = await Promise.all([
    prisma.consultation.findMany({
      include: consultationInclude,
      orderBy: { updatedAt: "desc" },
      take: 200,
    }),
    prisma.company.count({ where: { active: true } }),
  ]);

  return (
    <ConsoleApp
      initialConsultations={consultations.map(toConsultationDTO)}
      companyCount={companyCount}
    />
  );
}

import { SenpaiSignupForm } from "@/components/SenpaiSignupForm";
import { SetupRequired } from "@/components/SetupRequired";
import { loadOrNullIfNotSetUp, prisma } from "@/lib/db";
import { toCompanyDTO } from "@/lib/dto";

export const dynamic = "force-dynamic";

export default async function SenpaiSignupPage() {
  const companies = await loadOrNullIfNotSetUp(() =>
    prisma.company.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
    }),
  );

  if (companies === null) return <SetupRequired />;

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <section className="mb-6">
        <h1 className="font-display text-2xl leading-snug font-black">
          後輩に聞かれる側として、
          <br />
          <span className="text-green">30分だけ貸してください。</span>
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-sub">
          登録すると、あなたと属性の近い後輩からだけ申し込みが届きます。
          誰にでも見つかる一覧には載りません。受けるかどうかは毎回あなたが決めます。
          「かわりにお願いしたいこと」も先に書いておけます。
        </p>
      </section>

      <SenpaiSignupForm companies={companies.map(toCompanyDTO)} />
    </main>
  );
}

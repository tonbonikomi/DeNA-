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
          <span className="text-green">15分だけ貸してください。</span>
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-sub">
          登録すると、あなたのプロフィールが後輩の一覧に並びます。
          受けるかどうかは毎回あなたが決められますし、
          「かわりにお願いしたいこと」も先に書いておけます。
          今月の受付人数も自分で決められます。
        </p>
      </section>

      <SenpaiSignupForm companies={companies.map(toCompanyDTO)} />
    </main>
  );
}

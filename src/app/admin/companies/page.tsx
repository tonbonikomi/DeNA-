import { CompanyManager } from "@/components/CompanyManager";
import { SetupRequired } from "@/components/SetupRequired";
import { loadOrNullIfNotSetUp, prisma } from "@/lib/db";
import { toCompanyDTO } from "@/lib/dto";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

export default async function CompaniesPage() {
  const companies = await loadOrNullIfNotSetUp(() =>
    prisma.company.findMany({ orderBy: [{ active: "desc" }, { name: "asc" }] }),
  );

  if (companies === null) return <SetupRequired />;

  return <CompanyManager initialCompanies={companies.map(toCompanyDTO)} />;
}

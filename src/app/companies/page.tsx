import { CompanyManager } from "@/components/CompanyManager";
import { prisma } from "@/lib/db";
import { toCompanyDTO } from "@/lib/dto";

export const dynamic = "force-dynamic";

export default async function CompaniesPage() {
  const companies = await prisma.company.findMany({
    orderBy: [{ active: "desc" }, { name: "asc" }],
  });

  return <CompanyManager initialCompanies={companies.map(toCompanyDTO)} />;
}

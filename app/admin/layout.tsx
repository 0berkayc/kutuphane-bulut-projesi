import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { pendingRequestWhere } from "@/lib/requests";
import AdminNav from "@/components/AdminNav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const pendingRequests = await prisma.extensionRequest.count({ where: pendingRequestWhere });

  return (
    <div>
      <h1 className="text-2xl font-semibold">Yönetim paneli</h1>
      <div className="mt-4">
        <AdminNav pendingRequests={pendingRequests} />
      </div>
      <div className="mt-6">{children}</div>
    </div>
  );
}

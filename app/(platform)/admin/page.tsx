import Card from "@/components/ui/Card";

export const revalidate = 60;

export default async function AdminPage() {
  return (
    <main className="px-4 md:px-6 pt-5 pb-10">
      <div className="mx-auto w-full max-w-[1400px]">
        <h1 className="text-[28px] md:text-[32px] font-semibold tracking-tight leading-tight">
          Admin
        </h1>
        <p className="text-white/60 text-sm mt-1">
          Administrative controls (demo). Replace with real auth & RBAC later.
        </p>

        <div className="grid md:grid-cols-3 gap-4 mt-6">
          <Card className="p-4 bg-gradient-to-b from-white/[0.07] to-white/[0.03] border-white/10">
            <div className="text-white/85 font-medium">Users</div>
            <div className="text-white/60 text-sm mt-1">Manage roles and access.</div>
          </Card>
          <Card className="p-4 bg-gradient-to-b from-white/[0.07] to-white/[0.03] border-white/10">
            <div className="text-white/85 font-medium">Pipelines</div>
            <div className="text-white/60 text-sm mt-1">Ingestion & QA status.</div>
          </Card>
          <Card className="p-4 bg-gradient-to-b from-white/[0.07] to-white/[0.03] border-white/10">
            <div className="text-white/85 font-medium">Billing</div>
            <div className="text-white/60 text-sm mt-1">Usage & quotas.</div>
          </Card>
        </div>
      </div>
    </main>
  );
}
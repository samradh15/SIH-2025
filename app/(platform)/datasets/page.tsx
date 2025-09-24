import Card from "@/components/ui/Card";

export const revalidate = 60;

export default async function DatasetsPage() {
  return (
    <main className="px-4 md:px-6 pt-5 pb-10">
      <div className="mx-auto w-full max-w-[1400px]">
        <h1 className="text-[28px] md:text-[32px] font-semibold tracking-tight leading-tight">
          Datasets
        </h1>
        <p className="text-white/60 text-sm mt-1">
          Registry of onboarded data sources (mock placeholder).
        </p>

        <div className="grid md:grid-cols-3 gap-4 mt-6">
          {["eDNA archives", "Vessel surveys", "Satellite (SST/Chl-a)"].map((name) => (
            <Card
              key={name}
              className="p-4 bg-gradient-to-b from-white/[0.07] to-white/[0.03] border-white/10 shadow-[0_10px_40px_rgba(0,0,0,0.35)]"
            >
              <div className="text-white/85 font-medium">{name}</div>
              <div className="text-white/60 text-sm mt-1">
                Coming soon — wire to real registry.
              </div>
            </Card>
          ))}
        </div>
      </div>
    </main>
  );
}
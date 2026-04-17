import { useParams, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export default function Standings() {
  const params = useParams();
  const roundId = parseInt(params.id || "0", 10);

  return (
    <div className="p-4 space-y-6">
      <header className="flex items-center gap-3 py-4">
        <Link href={`/rounds/${roundId}`}>
          <Button variant="ghost" size="icon" className="rounded-full">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <h1 className="text-2xl font-bold">Standings</h1>
      </header>

      <div className="bg-card border border-border rounded-xl p-4 text-center text-muted-foreground border-dashed">
        Standings Dashboard UI...
      </div>
    </div>
  );
}
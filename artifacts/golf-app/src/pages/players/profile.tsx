import { useParams } from "wouter";
import { useGetPlayer, useGetPlayerStats } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils";

export default function PlayerProfile() {
  const params = useParams();
  const id = parseInt(params.id || "0", 10);

  const { data: player, isLoading: loadingPlayer } = useGetPlayer(id);
  const { data: stats, isLoading: loadingStats } = useGetPlayerStats(id);

  if (loadingPlayer || loadingStats) {
    return <div className="p-4"><Skeleton className="w-full h-32 rounded-xl mb-4" /></div>;
  }

  if (!id || !player) return <div className="p-4 text-muted-foreground">Player not found</div>;

  return (
    <div className="p-4 space-y-6">
      <header className="py-6 text-center">
        <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-4xl mx-auto mb-4 border-4 border-white shadow-sm">
          {player.name.charAt(0).toUpperCase()}
        </div>
        <h1 className="text-3xl font-bold text-foreground">{player.name}</h1>
        <p className="text-muted-foreground font-medium text-lg mt-1">
          HCP: {player.handicapIndex ?? "None"}
        </p>
        {player.paymentHandle && (
          <p className="text-sm text-muted-foreground mt-1">{player.paymentHandle}</p>
        )}
      </header>

      {stats && (
        <div className="grid grid-cols-2 gap-3">
          <StatCard
            label="Net Balance"
            value={formatCurrency(stats.netBalance)}
            highlight={stats.netBalance > 0 ? "positive" : stats.netBalance < 0 ? "negative" : "neutral"}
          />
          <StatCard label="Rounds" value={stats.totalRounds} />
          <StatCard label="Winnings" value={formatCurrency(stats.totalWinnings)} />
          <StatCard label="Losses" value={formatCurrency(stats.totalLosses)} />
          <StatCard label="Skins Won" value={stats.skinsWon} />
          <StatCard label="Birdies" value={stats.birdiesTotal} />
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  highlight = "neutral",
}: {
  label: string;
  value: string | number;
  highlight?: "positive" | "negative" | "neutral";
}) {
  const colors = {
    positive: "text-green-600",
    negative: "text-red-600",
    neutral: "text-foreground",
  };

  return (
    <div className="bg-card border border-border rounded-xl p-4 text-center">
      <p className="text-xs uppercase text-muted-foreground font-bold tracking-wider mb-1">{label}</p>
      <p className={`text-2xl font-black ${colors[highlight]}`}>{value}</p>
    </div>
  );
}

import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useGetPlayer, useGetPlayerStats, useUpdatePlayer, useDeletePlayer } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
import { Pencil, Trash2, X, Check } from "lucide-react";

interface EditForm {
  name: string;
  handicapIndex: string;
  paymentHandle: string;
}

export default function PlayerProfile() {
  const params = useParams();
  const [, navigate] = useLocation();
  const id = parseInt(params.id || "0", 10);
  const queryClient = useQueryClient();

  const { data: player, isLoading: loadingPlayer } = useGetPlayer(id);
  const { data: stats, isLoading: loadingStats } = useGetPlayerStats(id);
  const updatePlayer = useUpdatePlayer({ mutation: { onSuccess: () => queryClient.invalidateQueries() } });
  const deletePlayer = useDeletePlayer({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries();
        navigate("/players");
      },
    },
  });

  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<EditForm>({ name: "", handicapIndex: "", paymentHandle: "" });

  const startEditing = () => {
    if (!player) return;
    setForm({
      name: player.name,
      handicapIndex: player.handicapIndex != null ? String(player.handicapIndex) : "",
      paymentHandle: player.paymentHandle ?? "",
    });
    setEditing(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      await updatePlayer.mutateAsync({
        id,
        data: {
          name: form.name.trim(),
          handicapIndex: form.handicapIndex ? parseFloat(form.handicapIndex) : null,
          paymentHandle: form.paymentHandle.trim() || null,
        },
      });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    await deletePlayer.mutateAsync({ id });
  };

  if (loadingPlayer || loadingStats) {
    return <div className="p-4"><Skeleton className="w-full h-32 rounded-xl mb-4" /></div>;
  }

  if (!id || !player) return <div className="p-4 text-muted-foreground">Player not found</div>;

  return (
    <div className="p-4 space-y-6 pb-24">
      <header className="py-6 text-center relative">
        <div className="absolute top-4 right-0 flex gap-2">
          <button onClick={startEditing} className="p-2 text-muted-foreground hover:text-foreground">
            <Pencil size={18} />
          </button>
          <button onClick={() => setConfirmDelete(true)} className="p-2 text-muted-foreground hover:text-destructive">
            <Trash2 size={18} />
          </button>
        </div>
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

      {editing && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50" onClick={() => setEditing(false)}>
          <div className="bg-background w-full max-w-md rounded-t-2xl p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-lg">Edit Player</h2>
              <button onClick={() => setEditing(false)} className="p-1 text-muted-foreground">
                <X size={20} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-foreground block mb-1">Name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground block mb-1">Handicap Index</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="54"
                  value={form.handicapIndex}
                  onChange={(e) => setForm((f) => ({ ...f, handicapIndex: e.target.value }))}
                  placeholder="e.g. 12.4"
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground block mb-1">Payment Handle (optional)</label>
                <input
                  type="text"
                  value={form.paymentHandle}
                  onChange={(e) => setForm((f) => ({ ...f, paymentHandle: e.target.value }))}
                  placeholder="@venmo or $cashtag"
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>

            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setEditing(false)} disabled={saving}>
                Cancel
              </Button>
              <Button className="flex-1" onClick={handleSave} disabled={saving}>
                {saving ? "Saving..." : <><Check size={16} /> Save</>}
              </Button>
            </div>
          </div>
        </div>
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50" onClick={() => setConfirmDelete(false)}>
          <div className="bg-background w-full max-w-md rounded-t-2xl p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-bold text-lg text-destructive">Delete Player?</h2>
            <p className="text-sm text-muted-foreground">
              This will permanently delete <strong>{player.name}</strong> and all associated data. This cannot be undone.
            </p>
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setConfirmDelete(false)}>
                Cancel
              </Button>
              <Button variant="destructive" className="flex-1" onClick={handleDelete}>
                Delete
              </Button>
            </div>
          </div>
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

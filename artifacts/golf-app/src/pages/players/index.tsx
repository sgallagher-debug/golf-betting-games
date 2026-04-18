import { useState } from "react";
import { useListPlayers, useCreatePlayer } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { UserPlus, User, X } from "lucide-react";

interface AddPlayerForm {
  name: string;
  handicapIndex: string;
  paymentHandle: string;
}

const EMPTY_FORM: AddPlayerForm = { name: "", handicapIndex: "", paymentHandle: "" };

export default function PlayersIndex() {
  const { data: players, isLoading } = useListPlayers();
  const queryClient = useQueryClient();
  const createPlayer = useCreatePlayer({
    mutation: { onSuccess: () => queryClient.invalidateQueries() },
  });

  const [showDialog, setShowDialog] = useState(false);
  const [form, setForm] = useState<AddPlayerForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    if (!form.name.trim()) {
      setError("Name is required.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await createPlayer.mutateAsync({
        data: {
          name: form.name.trim(),
          handicapIndex: form.handicapIndex ? parseFloat(form.handicapIndex) : null,
          paymentHandle: form.paymentHandle.trim() || null,
        },
      });
      setShowDialog(false);
      setForm(EMPTY_FORM);
    } catch {
      setError("Failed to create player. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 space-y-6 pb-24">
      <header className="flex items-center justify-between py-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-primary">Players</h1>
          <p className="text-muted-foreground text-sm">Manage the roster</p>
        </div>
        <Button size="icon" variant="outline" className="rounded-full" onClick={() => setShowDialog(true)}>
          <UserPlus className="w-5 h-5" />
        </Button>
      </header>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}
        </div>
      ) : players && players.length > 0 ? (
        <div className="space-y-3">
          {players.map((player) => (
            <Link key={player.id} href={`/players/${player.id}`} className="block">
              <div className="bg-card border border-border rounded-xl p-4 flex items-center justify-between hover-elevate">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                    {player.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">{player.name}</p>
                    <p className="text-xs text-muted-foreground">{player.paymentHandle || "No payment handle"}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-black text-lg">{player.handicapIndex ?? "N/A"}</p>
                  <p className="text-[10px] uppercase text-muted-foreground font-bold tracking-wider">HCP</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="bg-muted/50 rounded-xl p-8 text-center border border-dashed border-border">
          <User className="w-12 h-12 mx-auto text-muted-foreground opacity-50 mb-3" />
          <h3 className="font-bold text-foreground">No Players Yet</h3>
          <p className="text-muted-foreground text-sm mb-4">Add your friends to start playing games.</p>
          <Button onClick={() => setShowDialog(true)}>Add Player</Button>
        </div>
      )}

      {showDialog && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50" onClick={() => setShowDialog(false)}>
          <div className="bg-background w-full max-w-md rounded-t-2xl p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-lg">Add Player</h2>
              <button onClick={() => setShowDialog(false)} className="p-1 text-muted-foreground">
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
                  placeholder="Full name"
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

              {error && <p className="text-sm text-destructive">{error}</p>}
            </div>

            <Button className="w-full" onClick={handleSave} disabled={saving}>
              {saving ? "Adding..." : "Add Player"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

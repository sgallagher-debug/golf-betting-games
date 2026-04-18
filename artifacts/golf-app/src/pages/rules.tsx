import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

interface RuleCard {
  title: string;
  tagline: string;
  howItWorks: string;
  example: string;
  houseRules: string[];
}

const RULES: RuleCard[] = [
  {
    title: "Nassau",
    tagline: "Three bets in one — front, back, and overall.",
    howItWorks:
      "Nassau splits the round into three separate matches: front nine, back nine, and all 18 holes. The player (or team) who wins the most holes in each segment wins that bet. Ties push. In a 9-hole round, Nassau becomes a single overall match.",
    example:
      "Stakes are $5 each. Alice wins the front nine 5-4 in holes and collects $5. Bob wins the back nine, and Carol wins the overall — each segment pays out independently.",
    houseRules: [
      "Press: A player who falls 2-down may call a new bet (a \"press\") for the remaining holes.",
      "Auto-press: Presses trigger automatically at a set deficit — typically 2-down.",
      "Carryover: Tied segments can roll into a sudden-death playoff hole.",
    ],
  },
  {
    title: "Skins",
    tagline: "Win holes outright — ties carry the pot forward.",
    howItWorks:
      "Each hole is worth one skin. The player with the lowest score on a hole wins the skin and its dollar value. If two or more players tie, nobody wins and the skin carries over to the next hole, growing the pot.",
    example:
      "Skins worth $2 each. Holes 1-3 all tie. On hole 4, Alice birdies while everyone else makes par — she collects $8 (4 skins × $2). The pot resets on hole 5.",
    houseRules: [
      "Gross vs. Net: Skins can be played with gross or handicap-adjusted net scores.",
      "Locked skins: Once a skin is won it cannot be carried over — even if the next hole ties.",
      "Carryover limit: Cap the maximum carryover (e.g., 5 skins) to prevent runaway pots.",
    ],
  },
  {
    title: "Match Play",
    tagline: "Hole by hole — first to win more holes wins the match.",
    howItWorks:
      "Two players compete head-to-head. The player with the lower score wins the hole and goes \"1 up.\" The match ends when one player leads by more holes than remain — e.g., \"3 & 2\" means 3 up with 2 to play. Match play is for exactly 2 players.",
    example:
      "Alice is 3 up with 2 holes left. She wins the match 3 & 2 and collects the agreed stake.",
    houseRules: [
      "Concessions: A player may concede a hole, a putt, or the entire match at any time.",
      "Handicap strokes: Apply strokes by hole handicap rank so weaker players get help on the toughest holes.",
      "Press: The losing player can call a new side-match within the existing match.",
    ],
  },
  {
    title: "Best Ball",
    tagline: "Teams compete using each team's best score per hole.",
    howItWorks:
      "Players are split into two teams (typically 2v2). On each hole, each team counts only their best (lowest) score. The team winning the most holes wins the match and collects the stake.",
    example:
      "Team A: Alice 4, Bob 5 — best ball 4. Team B: Carol 3, Dave 6 — best ball 3. Team B wins the hole. After 18 holes, the team ahead wins.",
    houseRules: [
      "Net scoring: Apply each player's handicap strokes for fairer team matchups.",
      "All-square playoff: If tied after 18, play sudden death until a team wins a hole.",
      "Scramble hybrid: Teams can agree to play the best drive as a scramble on designated holes.",
    ],
  },
  {
    title: "Dots / Junk",
    tagline: "Side bets for standout shots and achievements.",
    howItWorks:
      "Players earn dots for specific achievements on any hole. Each dot is worth a fixed dollar amount. At the end of the round, dot totals are settled — players with more dots collect from those with fewer.",
    example:
      "Dots worth $2 each. Alice earns a birdie (+1), a sandy par (+1), and a greenie (+1) during the round — she finishes +3 dots = +$6 relative to the group average.",
    houseRules: [
      "Birdie: Score one under par on a hole — earns 1 dot.",
      "Eagle: Score two under par — typically earns 2 dots.",
      "Sandy: Make par or better after being in a greenside bunker.",
      "Greenie: Closest to the pin on a par-3 in regulation, only awarded if par or better is made.",
      "Barkie: Make par or better after hitting a tree.",
      "Poley: One-putt from outside 20 feet.",
      "Snake: Two-putt or worse from inside 3 feet — loses a dot instead of earning.",
    ],
  },
  {
    title: "Quota",
    tagline: "Beat your personal target — earn points, collect rewards.",
    howItWorks:
      "Each player has a quota (target points) based on their handicap index: Quota = 36 − handicap. Points are earned per hole — Bogey=1, Par=2, Birdie=4, Eagle=8. Players who exceed their quota win; those who fall short owe the difference.",
    example:
      "Alice has handicap 12, so her quota is 24. She scores 28 points — she's +4 and collects $4 at $1/point. Dave has handicap 4, quota 32, scores 28 — he's -4 and pays $4.",
    houseRules: [
      "Standard quota: Quota = 36 − handicap index. Double bogey or worse = 0 points.",
      "Point scale: Eagle=8, Birdie=4, Par=2, Bogey=1, Double bogey or worse=0.",
      "Net scoring variant: Use net scores so all players target 36 points.",
    ],
  },
  {
    title: "Stroke Play",
    tagline: "Total strokes — lowest score wins the round.",
    howItWorks:
      "Every stroke on every hole counts. The player with the fewest total strokes at the end wins the agreed stake. Handicap strokes can be subtracted for net stroke play.",
    example:
      "Final scores: Alice 82, Bob 78, Carol 85, Dave 80. Bob wins with 78 and collects the stake from all others.",
    houseRules: [
      "Gross vs. Net: In net stroke play subtract each player's course handicap from their total.",
      "Per-hole payout: Combine stroke play with a per-hole dollar value for a hybrid format.",
      "Fewest 3-putts: Add a side bet for the player with the fewest three-putt holes.",
    ],
  },
];

function RuleCardComponent({ rule }: { rule: RuleCard }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      <button
        className="w-full flex items-start justify-between p-4 text-left"
        onClick={() => setOpen((v) => !v)}
      >
        <div className="flex-1 pr-3">
          <h2 className="font-bold text-base text-foreground">{rule.title}</h2>
          <p className="text-sm text-muted-foreground mt-0.5">{rule.tagline}</p>
        </div>
        {open ? (
          <ChevronUp className="text-muted-foreground shrink-0 mt-0.5" size={18} />
        ) : (
          <ChevronDown className="text-muted-foreground shrink-0 mt-0.5" size={18} />
        )}
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-4 border-t border-border pt-4">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">How it Works</h3>
            <p className="text-sm text-foreground leading-relaxed">{rule.howItWorks}</p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Example</h3>
            <p className="text-sm text-foreground leading-relaxed bg-muted/40 rounded-lg p-3">
              {rule.example}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">House Rules</h3>
            <ul className="space-y-1.5">
              {rule.houseRules.map((hr, i) => (
                <li key={i} className="flex gap-2 text-sm text-foreground">
                  <span className="text-primary font-bold shrink-0">•</span>
                  <span>{hr}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Rules() {
  return (
    <div className="p-4 space-y-6 pb-24">
      <header className="py-4">
        <h1 className="text-2xl font-bold tracking-tight text-primary">Game Rules</h1>
        <p className="text-muted-foreground text-sm">Tap a game to see how it works, examples, and common house rules.</p>
      </header>

      <div className="space-y-3">
        {RULES.map((rule) => (
          <RuleCardComponent key={rule.title} rule={rule} />
        ))}
      </div>
    </div>
  );
}

import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { Layout } from "@/components/layout";

import Home from "@/pages/home";
import PlayersIndex from "@/pages/players/index";
import PlayerProfile from "@/pages/players/profile";
import NewRound from "@/pages/rounds/new";
import HoleEntry from "@/pages/rounds/hole-entry";
import Standings from "@/pages/rounds/standings";
import Settlement from "@/pages/rounds/settlement";
import Rules from "@/pages/rules";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/players" component={PlayersIndex} />
      <Route path="/players/:id" component={PlayerProfile} />
      <Route path="/rounds/new" component={NewRound} />
      <Route path="/rounds/:id" component={HoleEntry} />
      <Route path="/rounds/:id/standings" component={Standings} />
      <Route path="/rounds/:id/settlement" component={Settlement} />
      <Route path="/rules" component={Rules} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Layout>
            <Router />
          </Layout>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import DashboardLayout from "./components/DashboardLayout";
import Home from "./pages/Home";
import TemplatesPage from "./pages/TemplatesPage";
import DocumentsPage from "./pages/DocumentsPage";
import ExtractionPage from "./pages/ExtractionPage";
import ApprovalsPage from "./pages/ApprovalsPage";
import NotificationsPage from "./pages/NotificationsPage";
import SettingsPage from "./pages/SettingsPage";
import NotFound from "./pages/NotFound";

function DashboardRoutes() {
  return (
    <DashboardLayout>
      <Switch>
        <Route path="/dashboard" component={Home} />
        <Route path="/templates" component={TemplatesPage} />
        <Route path="/documents" component={DocumentsPage} />
        <Route path="/extraction" component={ExtractionPage} />
        <Route path="/approvals" component={ApprovalsPage} />
        <Route path="/notifications" component={NotificationsPage} />
        <Route path="/settings" component={SettingsPage} />
        <Route path="/404" component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </DashboardLayout>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/dashboard/*" component={DashboardRoutes} />
      <Route path="/templates/*" component={DashboardRoutes} />
      <Route path="/documents/*" component={DashboardRoutes} />
      <Route path="/extraction/*" component={DashboardRoutes} />
      <Route path="/approvals/*" component={DashboardRoutes} />
      <Route path="/notifications/*" component={DashboardRoutes} />
      <Route path="/settings/*" component={DashboardRoutes} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;

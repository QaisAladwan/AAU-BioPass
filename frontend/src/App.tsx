import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { AppShell } from '@/components/app-shell';
import Dashboard from '@/pages/dashboard';
import UsersPage from '@/pages/users';
import UserDetail from '@/pages/user-detail';
import NotFound from '@/pages/not-found';
import {
  AttendancePage,
  AuditLogsPage,
  AuthenticationPage,
  FacilityAccessPage,
  FingerprintPage,
  HealthCenterPage,
  LibraryPage,
  QueuePage,
  RfidPage,
  RolesPage,
} from '@/pages/operations';

const queryClient = new QueryClient();

function Router() {
  return (
    <RoutedErrorBoundary>
      <AppShell>
        <Switch>
          <Route path="/" component={Dashboard} />
          <Route path="/users" component={UsersPage} />
          <Route path="/users/:id" component={UserDetail} />
          <Route path="/roles" component={RolesPage} />
          <Route path="/authentication" component={AuthenticationPage} />
          <Route path="/attendance" component={AttendancePage} />
          <Route path="/queue" component={QueuePage} />
          <Route path="/library" component={LibraryPage} />
          <Route path="/facility-access" component={FacilityAccessPage} />
          <Route path="/health-center" component={HealthCenterPage} />
          <Route path="/audit-logs" component={AuditLogsPage} />
          <Route path="/fingerprints" component={FingerprintPage} />
          <Route path="/rfid" component={RfidPage} />
          <Route component={NotFound} />
        </Switch>
      </AppShell>
    </RoutedErrorBoundary>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

import { useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import {
  Activity,
  ArrowLeft,
  BadgeCheck,
  Building2,
  ClipboardCheck,
  FileClock,
  Fingerprint,
  HeartPulse,
  LayoutDashboard,
  Library,
  LockKeyhole,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Users,
  CreditCard,
  X,
} from 'lucide-react';

interface AppShellProps {
  children: ReactNode;
}

const navGroups = [
  {
    label: 'Operations',
    items: [
      { href: '/', label: 'Overview', icon: LayoutDashboard },
      { href: '/users', label: 'Identity registry', icon: Users },
      {
        href: '/fingerprints',
        label: 'Fingerprint enrollment',
        icon: Fingerprint,
      },
      { href: '/rfid', label: 'RFID enrollment', icon: CreditCard },
      { href: '/attendance', label: 'Attendance', icon: ClipboardCheck },
      { href: '/queue', label: 'Service queue', icon: Activity },
    ],
  },
  {
    label: 'Campus services',
    items: [
      { href: '/library', label: 'Library', icon: Library },
      { href: '/facility-access', label: 'Facility access', icon: Building2 },
      { href: '/health-center', label: 'Health center', icon: HeartPulse },
    ],
  },
  {
    label: 'Governance',
    items: [
      { href: '/roles', label: 'Roles & permissions', icon: ShieldCheck },
      { href: '/authentication', label: 'Authentication', icon: LockKeyhole },
      { href: '/audit-logs', label: 'Audit logs', icon: FileClock },
    ],
  },
];

export function AppShell({ children }: AppShellProps) {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="app-shell flex min-h-[100dvh] text-foreground">
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          data-testid="button-close-navigation-overlay"
          className="fixed inset-0 z-30 bg-slate-950/45 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside
        className={`sidebar-surface fixed inset-y-0 left-0 z-40 flex w-[274px] flex-col text-slate-100 transition-transform duration-300 lg:static lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'} ${collapsed ? 'lg:w-[84px]' : ''}`}
      >
        <div className="flex h-[78px] items-center border-b border-white/10 px-5">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-3"
            data-testid="link-brand-home"
          >
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-teal-400 text-[var(--sidebar)] shadow-[0_6px_18px_rgba(38,208,194,0.22)]">
              <BadgeCheck size={23} strokeWidth={2.4} />
              <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-[hsl(var(--sidebar))] bg-amber-400" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="truncate text-[15px] font-extrabold tracking-[-0.03em]">
                  AAU-BioPass
                </div>
                <div className="mono-label mt-0.5 text-slate-400">
                  Operations console
                </div>
              </div>
            )}
          </Link>
          <button
            type="button"
            aria-label="Close navigation"
            data-testid="button-close-navigation"
            className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
            onClick={() => setMobileOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5">
          {navGroups.map((group) => (
            <div key={group.label} className="mb-6">
              {!collapsed && (
                <div className="mono-label mb-2 px-3 text-slate-500">
                  {group.label}
                </div>
              )}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const active =
                    location === item.href ||
                    (item.href !== '/' && location.startsWith(item.href));
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={collapsed ? item.label : undefined}
                      data-testid={`link-nav-${item.label.toLowerCase().replace(/[^a-z]+/g, '-')}`}
                      className={`group flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-[13px] font-semibold transition-colors ${active ? 'bg-teal-400 text-slate-950 shadow-[0_8px_16px_rgba(18,186,174,0.15)]' : 'text-slate-300 hover:bg-white/[0.075] hover:text-white'} ${collapsed ? 'justify-center' : ''}`}
                      onClick={() => setMobileOpen(false)}
                    >
                      <Icon size={17} strokeWidth={active ? 2.4 : 1.9} />
                      {!collapsed && <span>{item.label}</span>}
                      {!collapsed && item.href !== '/' && !active && (
                        <span className="ml-auto h-1.5 w-1.5 rounded-full bg-slate-600 opacity-0 transition-opacity group-hover:opacity-100" />
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-white/10 p-3">
          <div
            className={`flex items-center gap-3 rounded-xl bg-white/[0.06] p-3 ${collapsed ? 'justify-center' : ''}`}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-300 text-xs font-extrabold text-slate-900">
              AM
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="truncate text-xs font-bold">
                  Admin workspace
                </div>
                <div className="truncate text-[11px] text-slate-400">
                  Amman Arab University
                </div>
              </div>
            )}
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-[78px] items-center justify-between border-b border-border/80 bg-[hsl(var(--background)/.88)] px-4 backdrop-blur-xl sm:px-7 lg:px-10">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation"
              data-testid="button-open-navigation"
              className="rounded-xl border border-border bg-card p-2.5 text-muted-foreground hover:text-foreground lg:hidden"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={19} />
            </button>
            <button
              type="button"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              data-testid="button-toggle-sidebar"
              className="hidden rounded-xl border border-border bg-card p-2.5 text-muted-foreground transition-colors hover:text-foreground lg:block"
              onClick={() => setCollapsed((value) => !value)}
            >
              {collapsed ? (
                <PanelLeftOpen size={18} />
              ) : (
                <PanelLeftClose size={18} />
              )}
            </button>
            <div className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex">
              <span>AAU</span>
              <span className="text-border">/</span>
              <span className="font-semibold text-foreground">
                {location === '/'
                  ? 'Overview'
                  : location.slice(1).split('/')[0].replace(/-/g, ' ')}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="hidden items-center gap-2 rounded-full border border-border bg-card px-3 py-2 text-xs font-semibold text-muted-foreground md:flex">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Service status: operational
            </div>
            <button
              type="button"
              data-testid="button-account-menu"
              className="flex items-center gap-2 rounded-full border border-border bg-card py-1.5 pl-1.5 pr-3 text-left hover:border-primary/40"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-[10px] font-extrabold text-primary-foreground">
                AM
              </span>
              <span className="hidden text-xs font-bold sm:inline">
                A. Manager
              </span>
            </button>
          </div>
        </header>
        <main className="page-enter flex-1 p-4 sm:p-7 lg:px-10 lg:py-8">
          {children}
        </main>
        <footer className="px-4 pb-5 pt-1 text-center text-[10px] text-muted-foreground sm:px-7 lg:px-10 lg:text-left">
          AAU-BioPass <span className="mx-1 text-border">•</span> Identity and
          campus operations <span className="mx-1 text-border">•</span> v0.1
          workspace
        </footer>
      </div>
    </div>
  );
}

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      data-testid="link-back"
      className="mb-5 inline-flex items-center gap-2 text-xs font-bold text-muted-foreground transition-colors hover:text-primary"
    >
      <ArrowLeft size={14} />
      {label}
    </Link>
  );
}

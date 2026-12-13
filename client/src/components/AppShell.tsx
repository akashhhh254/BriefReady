import {
  History,
  LayoutDashboard,
  Menu,
  SquarePen,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { cn } from '../utils/cn.js';
import { Logo } from './Logo.js';
import { ModeBadge } from './ModeBadge.js';
import { ThemeToggle } from './ThemeToggle.js';

const navItems = [
  { to: '/app', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/app/new', label: 'New analysis', icon: SquarePen, end: false },
  { to: '/app/history', label: 'Analysis history', icon: History, end: false },
] as const;

function navClass({ isActive }: { isActive: boolean }): string {
  return cn(
    'relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors',
    isActive
      ? 'bg-ink/[0.055] text-ink'
      : 'text-muted hover:bg-ink/[0.04] hover:text-ink',
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }): ReactElement {
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center px-5">
        <Logo />
      </div>

      <nav className="flex-1 px-3 pt-3" aria-label="Workspace navigation">
        <p className="px-2.5 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-faint">
          Workspace
        </p>
        <div className="space-y-0.5">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={navClass}
              onClick={onNavigate}
            >
              {({ isActive }) => (
                <>
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute -left-3 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-r-full bg-accent transition-opacity',
                      isActive ? 'opacity-100' : 'opacity-0',
                    )}
                  />
                  <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {item.label}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      <div className="border-t border-line p-3">
        <div className="px-1 pb-2">
          <ModeBadge />
        </div>
        <ThemeToggle showLabel />
        <p className="mt-3 px-1 text-[10px] leading-4 text-faint">
          Analyses are stored in this browser tab only. No account or server-side history.
        </p>
      </div>
    </div>
  );
}

export function AppShell(): ReactElement {
  const [mobileOpen, setMobileOpen] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        return;
      }

      if (event.key !== 'Tab' || !drawerRef.current) return;
      const focusable = Array.from(
        drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.offsetParent !== null);
      if (focusable.length === 0) return;

      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
      menuButtonRef.current?.focus();
    };
  }, [mobileOpen]);

  return (
    <div className="min-h-screen bg-canvas">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-canvas"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside
        className="print-hidden fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-line bg-surface lg:block"
        aria-label="Sidebar"
      >
        <SidebarContent />
      </aside>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="print-hidden fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-ink/35 animate-fade-in"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
          />
          <aside
            ref={drawerRef}
            className="relative flex h-full w-[18rem] max-w-[85vw] flex-col border-r border-line bg-surface shadow-raised animate-slide-up"
            role="dialog"
            aria-modal="true"
            id="mobile-navigation"
            aria-label="Workspace navigation"
          >
            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-3 rounded-lg p-1.5 text-muted hover:bg-ink/5 hover:text-ink"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      ) : null}

      <div className="min-w-0 lg:pl-64">
        {/* Mobile top bar */}
        <header className="print-hidden sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-line bg-canvas/90 px-4 backdrop-blur-md lg:hidden">
          <button
            ref={menuButtonRef}
            type="button"
            className="btn-ghost -ml-2 h-9 w-9 p-0"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <Logo compact />
          <ThemeToggle />
        </header>

        <main id="main-content" className="min-w-0">
          <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

// SidebarLayout.tsx

import React from "react";
import {
  useSidebar,
  SidebarProvider,
  Sidebar,
  SidebarTrigger,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
} from "@/components/ui/sidebar";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";
import { Link, useMatches, Outlet } from "@tanstack/react-router";
import {
  Home as HomeIcon,
  LayoutDashboard,
  Settings,
  ChartSpline,
} from "lucide-react";
import Logo from "./assets/g372.svg";

import { useBenchmarkStore } from "./store/benchmarkStore";
import AppRouterProvider, { } from "./router";

/** ------------------------------------------------------------------
 * NAV CONFIG
 * ------------------------------------------------------------------*/
const navItems = [
  { label: "Home", to: "/", icon: HomeIcon },
  { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard },
  { label: "Benchmarks", to: "/benchmarks", icon: ChartSpline },
] as const;

const footerItem = { label: "Settings", to: "/settings", icon: Settings };

const labelMap = Object.fromEntries(
  navItems.map(({ to, label }) => [to, label])
);

/** ------------------------------------------------------------------
 * ROOT LAYOUT
 * ------------------------------------------------------------------*/
export function RootLayout() {
  return (
    <SidebarProvider>
      <AppSidebar />

      <main className="flex-1 flex flex-col">
        <SidebarTrigger className="m-3" />
        <div className="px-4 py-2">
          <AppBreadcrumbs />
        </div>
        <Outlet />
      </main>
    </SidebarProvider>
  );
}

/** ------------------------------------------------------------------
 * SIDEBAR
 * ------------------------------------------------------------------*/
export function AppSidebar() {
  const { state } = useSidebar();
  const isCollapsed = state === "collapsed";

  return (
    <Sidebar
      collapsible="icon"
      className="border-r w-60 data-[collapsible=icon]:w-24 transition-all ease-in-out duration-500"
    >
      <SidebarContent className="py-4">
        {/* Logo */}
        <div className="flex justify-center mt-4">
          <div
            className={
              "overflow-hidden transition-all duration-200 " +
              (isCollapsed ? "w-[calc(7.7rem/3)]" : "w-28")
            }
          >
            <img
              src={Logo}
              alt="FQE Bench Logo"
              className="dark:invert w-28 max-w-none flex-shrink-0"
            />
          </div>
        </div>

        <div className="mb-16" />

        {/* Navigation */}
        <SidebarGroup className="space-y-4">
          <SidebarGroupLabel className="px-4 py-1 text-sm font-semibold uppercase tracking-wide">
            Navigation
          </SidebarGroupLabel>
          <SidebarGroupContent className="px-2">
            <SidebarMenu className="space-y-3">
              {navItems.map(({ label, to, icon: Icon }) => (
                <SidebarMenuItem key={to}>
                  <SidebarMenuButton asChild>
                    <Link
                      to={to}
                      className="
                        flex items-center gap-4 px-6 py-5 text-lg font-medium w-full
                        rounded-md transition-colors duration-150 hover:bg-gray-100
                      "
                    >
                      <Icon
                        style={{ width: "20px", height: "20px" }}
                        className="flex-shrink-0"
                      />
                      <span className="truncate">{label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Footer */}
        <SidebarFooter className="mt-auto">
          <div className="px-2">
            <SidebarMenu className="space-y-3">
              <SidebarMenuItem key={footerItem.to}>
                <SidebarMenuButton asChild>
                  <Link
                    to={footerItem.to}
                    className="
                      flex items-center gap-4 px-6 py-5 text-lg font-medium w-full
                      rounded-md transition-colors duration-150 hover:bg-gray-100
                    "
                  >
                    {(({ icon: Icon }) => (
                      <Icon
                        style={{ width: "20px", height: "20px" }}
                        className="flex-shrink-0"
                      />
                    ))(footerItem)}
                    <span className="truncate">{footerItem.label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </div>
        </SidebarFooter>
      </SidebarContent>
    </Sidebar>
  );
}

/** ------------------------------------------------------------------
 * BREADCRUMBS
 * ------------------------------------------------------------------*/
export function AppBreadcrumbs() {
  const matches = useMatches();
  const { benchmarks, fetchBenchmarks } = useBenchmarkStore();

  React.useEffect(() => {
    fetchBenchmarks();
  }, [fetchBenchmarks]);

  const seen = new Set<string>();
  const crumbs = matches
    .filter((m) => m.pathname !== "/")
    .filter((m) => {
      const path = m.pathname.replace(/\/$/, "");
      if (seen.has(path)) return false;
      seen.add(path);
      return true;
    });

  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink asChild>
            <Link to="/">Home</Link>
          </BreadcrumbLink>
        </BreadcrumbItem>

        {crumbs.map((match, idx) => {
          const isLast = idx === crumbs.length - 1;

          // if this is the detail page, grab the benchmark name instead of the id
          /* eslint-disable */
          const benchmarkId = (match.params as any).benchmarkId;
          const isDetail = Boolean(
            benchmarkId && match.pathname !== "/benchmarks"
          );

          // Special handling for benchmark subroutes
          let label;
          if (benchmarkId && match.pathname !== "/benchmarks") {
            const benchmark = benchmarks.find(b => b.id === parseInt(benchmarkId));
            const benchmarkName = benchmark?.name || benchmarkId;
            
            // Check if this is a subroute like /benchmarks/1/execution
            const pathParts = match.pathname.split('/');
            const lastPart = pathParts[pathParts.length - 1];
            
            if (pathParts.length === 3 && pathParts[0] === '' && pathParts[1] === 'benchmarks') {
              // This is the base benchmark route /benchmarks/1
              label = benchmarkName;
            } else if (pathParts.length === 4 && pathParts[0] === '' && pathParts[1] === 'benchmarks') {
              // This is a subroute like /benchmarks/1/execution
              const sectionName = lastPart
                .replace(/-/g, " ")
                .replace(/\b\w/g, (l) => l.toUpperCase());
              label = sectionName;
            } else {
              label = benchmarkName;
            }
          } else {
            label = labelMap[match.pathname] ||
              match.pathname
                .split("/")
                .filter(Boolean)
                .pop()!
                .replace(/-/g, " ")
                .replace(/\b\w/g, (l) => l.toUpperCase());
          }

          return (
            <React.Fragment key={match.id}>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                {isLast && match.pathname === "/benchmarks" ? (
                  <BreadcrumbPage>{label}</BreadcrumbPage>
                ) : isLast ? (
                  <BreadcrumbPage>{label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink asChild>
                    <Link to={match.pathname}>{label}</Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </React.Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

export default function SidebarLayout() {
  return <AppRouterProvider />;
}

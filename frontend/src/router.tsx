// src/AppRouterProvider.tsx
import {
    RouterProvider,
    createRouter,
    createRootRoute,
    createRoute,
    Outlet,
} from "@tanstack/react-router"

import { SettingsPage } from "./components/SettingsPage"
import { BenchmarkList } from "./components/Benchmark"
import BenchmarkDetailView from "./components/benchmark/BenchmarkDetailView";
import BenchmarkConfig from "./components/benchmark/BenchmarkConfig";
import ExecutionPage from "./components/benchmark/ExecutionPage";
import ResultPage from "./components/benchmark/ResultPage";
import BenchmarkQueryPlan from "./components/benchmark/BenchmarkQueryPlan";
import DashboardPage from "./components/dashboard/DashboardPage";
import HomePage from "./components/home/HomePage";
import { RootLayout } from "./SidebarLayout"

// 1) Your root layout
const RootRoute = createRootRoute({
    component: RootLayout,
})

// 2) Top-level routes
const IndexRoute = createRoute({
    getParentRoute: () => RootRoute,
    path: "/",
    component: () => <HomePage />,
})

const DashboardRoute = createRoute({
    getParentRoute: () => RootRoute,
    path: "/dashboard",
    component: () => (
        <div className="p-6">
            <DashboardPage />
        </div>
    ),
})

const SettingsRoute = createRoute({
    getParentRoute: () => RootRoute,
    path: "/settings",
    component: () => (
        <div className="p-6">
            <div className="max-w-7xl mx-auto space-y-4">
                <h2 className="text-2xl font-semibold">Settings</h2>
                <SettingsPage />
            </div>
        </div>
    ),
})

// 3) Benchmarks layout: header + outlet only
const BenchmarksRoute = createRoute({
    getParentRoute: () => RootRoute,
    path: "/benchmarks",
    component: () => (
        <div className="p-6">
            <div className="max-w-7xl mx-auto space-y-4">
                <p className="text-2xl font-semibold">Benchmarks</p>
                <Outlet />
            </div>
        </div>
    ),
})

// 4a) INDEX child: renders your list at exactly /benchmarks
const BenchmarksIndexRoute = createRoute({
    getParentRoute: () => BenchmarksRoute,
    path: "/",                   // ← use "/" for an index route in code-based routing :contentReference[oaicite:0]{index=0}
    component: () => <BenchmarkList />,
})

// 4b) DYNAMIC parent: benchmark detail layout at /benchmarks/:benchmarkId  
export const BenchmarksRouteChildren = createRoute({
    getParentRoute: () => BenchmarksRoute,
    path: "$benchmarkId",        // dynamic segment
    params: {
        parse: (raw: { benchmarkId: string }) => ({
            benchmarkId: Number(raw.benchmarkId),
        }),
        stringify: (params: { benchmarkId: number }) => ({
            benchmarkId: String(params.benchmarkId),
        }),
    },
    component: () => <Outlet />,
})

// 4c) Benchmark subroutes - Configuration is the default
const BenchmarkConfigurationRoute = createRoute({
    getParentRoute: () => BenchmarksRouteChildren,
    path: "/",  // Default route - shows when going to /benchmarks/:id
    component: () => <BenchmarkConfig />,
})

const BenchmarkExecutionRoute = createRoute({
    getParentRoute: () => BenchmarksRouteChildren,
    path: "/execution",
    component: () => <ExecutionPage />,
})

const BenchmarkResultsRoute = createRoute({
    getParentRoute: () => BenchmarksRouteChildren,
    path: "/results",
    component: () => <ResultPage />,
})

const BenchmarkQueryPlansRoute = createRoute({
    getParentRoute: () => BenchmarksRouteChildren,
    path: "/query-plans",
    component: () => <BenchmarkQueryPlan />,
})

// 5) Build the tree
const routeTree = RootRoute.addChildren([
    IndexRoute,
    DashboardRoute,
    SettingsRoute,
    BenchmarksRoute.addChildren([
        BenchmarksIndexRoute,
        BenchmarksRouteChildren.addChildren([
            BenchmarkConfigurationRoute,
            BenchmarkExecutionRoute,
            BenchmarkResultsRoute,
            BenchmarkQueryPlansRoute,
        ]),
    ]),
])

const router = createRouter({ routeTree })

declare module "@tanstack/react-router" {
    interface Register {
        router: typeof router
    }
}

export default function AppRouterProvider() {
    return <RouterProvider router={router} />
}

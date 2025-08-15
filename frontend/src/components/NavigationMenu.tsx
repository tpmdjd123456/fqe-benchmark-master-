/**
 * Old and unused, can be deleted
 */

import * as React from "react"

import { cn } from "@/lib/utils"
import {
    NavigationMenu,
    NavigationMenuContent,
    NavigationMenuItem,
    NavigationMenuLink,
    NavigationMenuList,
    NavigationMenuTrigger,
} from "@/components/ui/navigation-menu"
import { ModeToggle } from "./mode-toggle";

const components: { title: string; href: string; description: string }[] = [
    {
        title: "Running Benchmarks",
        href: "/todo",
        description:
            "List of all Runs being executed across all Benchmarks",
    },
    {
        title: "FQE CLI Debug",
        href: "/todo2",
        description:
            "A CLI for directly executing queries for debugging purposes",
    },
    {
        title: "Stats",
        href: "todo3",
        description:
            "Stats of all Benchmarks created",
    },
    {
        title: "Settings",
        href: "/todo6",
        description:
            "Web Settings",
    },
]

export function BenchmarkNavigationMenu() {
    return (
        <div className="w-full flex items-center justify-between px-4 py-2 ">
            {/* Centered Menu */}
            <div className="flex justify-center flex-1">
                <NavigationMenu>
                    <NavigationMenuList>
                        <NavigationMenuItem>
                            <NavigationMenuTrigger>Getting started</NavigationMenuTrigger>
                            <NavigationMenuContent>
                                <ul className="grid gap-3 p-4 md:w-[400px] lg:w-[500px] lg:grid-cols-[.75fr_1fr]">
                                    <li className="row-span-3">
                                        <NavigationMenuLink asChild>
                                            <a
                                                className="flex h-full w-full select-none flex-col justify-end rounded-md bg-gradient-to-b from-muted/50 to-muted p-3 no-underline outline-none focus:shadow-md"
                                                href="/"
                                            >
                                                <div className="mb-2 mt-4 text-lg font-medium">
                                                    Home
                                                </div>
                                                <p className="text-sm leading-tight text-muted-foreground">
                                                    An Overview on where to start
                                                </p>
                                            </a>
                                        </NavigationMenuLink>
                                    </li>
                                    <ListItem href="/docs" title="Introduction">
                                        How to use the Benchmarking Application
                                    </ListItem>
                                    <ListItem href="/docs/installation" title="Adding FQE Systems">
                                        How to add more FQE Systems like Trino
                                    </ListItem>
                                    <ListItem href="/docs/primitives/typography" title="Architecture">
                                        Benchmarking Architecture and Core Principles
                                    </ListItem>
                                </ul>
                            </NavigationMenuContent>
                        </NavigationMenuItem>

                        <NavigationMenuItem>
                            <NavigationMenuTrigger>Components</NavigationMenuTrigger>
                            <NavigationMenuContent>
                                <ul className="grid w-[400px] gap-3 p-4 md:w-[500px] md:grid-cols-2 lg:w-[600px]">
                                    {components.map((component) => (
                                        <ListItem
                                            key={component.title}
                                            title={component.title}
                                            href={component.href}
                                        >
                                            {component.description}
                                        </ListItem>
                                    ))}
                                </ul>
                            </NavigationMenuContent>
                        </NavigationMenuItem>
                    </NavigationMenuList>
                </NavigationMenu>
            </div>

            <div className="ml-4">
                <ModeToggle />
            </div>
        </div>
    );
}


const ListItem = React.forwardRef<
    React.ComponentRef<"a">,
    React.ComponentPropsWithoutRef<"a">
>(({ className, title, children, ...props }, ref) => {
    return (
        <li>
            <NavigationMenuLink asChild>
                <a
                    ref={ref}
                    className={cn(
                        "block select-none space-y-1 rounded-md p-3 leading-none no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground",
                        className
                    )}
                    {...props}
                >
                    <div className="text-sm font-medium leading-none">{title}</div>
                    <p className="line-clamp-2 text-sm leading-snug text-muted-foreground">
                        {children}
                    </p>
                </a>
            </NavigationMenuLink>
        </li>
    )
})
ListItem.displayName = "ListItem"
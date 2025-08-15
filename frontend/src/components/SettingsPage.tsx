import { useTheme } from "@/components/theme-provider"
import {
    Select,
    SelectTrigger,
    SelectValue,
    SelectContent,
    SelectItem,
} from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Sun, Moon, SunMoon, Palette } from "lucide-react"
import { useState, useEffect } from "react"

type ColorTheme = "default" | "blue" | "green" | "purple" | "orange" | "red"

export function SettingsPage() {
    const { theme, setTheme } = useTheme()
    const [colorTheme, setColorTheme] = useState<ColorTheme>("default")

    useEffect(() => {
        const savedColorTheme = localStorage.getItem("color-theme") as ColorTheme
        if (savedColorTheme) {
            setColorTheme(savedColorTheme)
            applyColorTheme(savedColorTheme)
        }
    }, [])

    const applyColorTheme = (newTheme: ColorTheme) => {
        const root = document.documentElement
        
        // Remove existing color theme classes
        root.classList.remove("theme-default", "theme-blue", "theme-green", "theme-purple", "theme-orange", "theme-red")
        
        // Add new color theme class
        root.classList.add(`theme-${newTheme}`)
        
        // Save to localStorage
        localStorage.setItem("color-theme", newTheme)
    }

    const handleColorThemeChange = (newTheme: ColorTheme) => {
        setColorTheme(newTheme)
        applyColorTheme(newTheme)
    }

    const colorThemeOptions = [
        { value: "default", label: "Default", color: "bg-slate-600" },
        { value: "blue", label: "Ocean Blue", color: "bg-blue-600" },
        { value: "green", label: "Forest Green", color: "bg-green-600" },
        { value: "purple", label: "Royal Purple", color: "bg-purple-600" },
        { value: "orange", label: "Sunset Orange", color: "bg-orange-600" },
        { value: "red", label: "Ruby Red", color: "bg-red-600" },
    ] as const;

    return (
        <div className="py-8 px-6">
            <div className="max-w-2xl space-y-6">
                <div>
                    <h1 className="text-3xl font-bold">Preferences</h1>
                    <p className="text-muted-foreground mt-2">
                        Customize your FQE Benchmark experience
                    </p>
                </div>

                {/* Dark/Light Mode */}
                <Card>
                    <CardHeader>
                        <CardTitle>Appearance</CardTitle>
                        <CardDescription>
                            Choose between light, dark, or system preference
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Select value={theme} onValueChange={setTheme}>
                            <SelectTrigger className="w-[200px]">
                                <SelectValue placeholder="Theme" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="light">
                                    <div className="flex items-center space-x-2">
                                        <Sun className="h-4 w-4 text-yellow-500" />
                                        <span>Light</span>
                                    </div>
                                </SelectItem>
                                <SelectItem value="dark">
                                    <div className="flex items-center space-x-2">
                                        <Moon className="h-4 w-4 text-blue-300" />
                                        <span>Dark</span>
                                    </div>
                                </SelectItem>
                                <SelectItem value="system">
                                    <div className="flex items-center space-x-2">
                                        <SunMoon className="h-4 w-4" />
                                        <span>System</span>
                                    </div>
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </CardContent>
                </Card>

                {/* Color Theme */}
                <Card>
                    <CardHeader>
                        <CardTitle>Colors</CardTitle>
                        <CardDescription>
                            Choose a color scheme for the application
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Select value={colorTheme} onValueChange={handleColorThemeChange}>
                            <SelectTrigger className="w-[200px]">
                                <SelectValue placeholder="Color Theme" />
                            </SelectTrigger>
                            <SelectContent>
                                {colorThemeOptions.map((option) => (
                                    <SelectItem key={option.value} value={option.value}>
                                        <div className="flex items-center space-x-2">
                                            <div className={`h-4 w-4 rounded-full ${option.color}`} />
                                            <span>{option.label}</span>
                                        </div>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        
                        {/* Color Theme Preview */}
                        <div className="mt-4 p-4 rounded-lg border bg-card">
                            <h4 className="text-sm font-medium mb-2">Preview</h4>
                            <div className="flex space-x-2">
                                <div className="px-3 py-1 bg-primary text-primary-foreground rounded-md text-sm">
                                    Primary
                                </div>
                                <div className="px-3 py-1 bg-secondary text-secondary-foreground rounded-md text-sm">
                                    Secondary
                                </div>
                                <div className="px-3 py-1 bg-accent text-accent-foreground rounded-md text-sm">
                                    Accent
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

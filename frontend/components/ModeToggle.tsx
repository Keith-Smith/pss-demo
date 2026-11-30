"use client"

import * as React from "react"
import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"

export function ModeToggle() {
    const { theme, setTheme } = useTheme()

    return (
        <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-input bg-background/50 hover:bg-accent hover:text-accent-foreground transition-colors relative overflow-hidden"
        >
            <div className="relative h-[1.2rem] w-[1.2rem] flex items-center justify-center">
                <Sun className="h-full w-full absolute hover:text-amber-500 transition-all text-slate-900 duration-300 dark:-rotate-90 dark:opacity-0" />
                <Moon className="h-full w-full absolute hover:text-blue-500 transition-all text-slate-100 rotate-90 opacity-0 duration-300 dark:rotate-0 dark:opacity-100" />
            </div>
            <span className="sr-only">Toggle theme</span>
        </button>
    )
}

import * as React from 'react'
import { cn } from '@/lib/utils'
const make = (base: string) => ({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) => <div className={cn(base, className)} {...p} />
export const Card = make('rounded-2xl border bg-card shadow-sm min-w-0')
export const CardHeader = make('flex flex-col gap-1 p-5 pb-3')
export const CardTitle = make('font-semibold leading-tight')
export const CardDescription = make('text-sm text-muted-foreground')
export const CardContent = make('p-5 pt-2')

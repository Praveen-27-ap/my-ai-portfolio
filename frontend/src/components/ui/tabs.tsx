import * as T from '@radix-ui/react-tabs'
import * as React from 'react'
import { cn } from '@/lib/utils'
export const Tabs = T.Root
export const TabsList = ({ className, ...p }: React.ComponentProps<typeof T.List>) => <T.List className={cn('flex flex-wrap gap-1 rounded-xl bg-muted p-1', className)} {...p} />
export const TabsTrigger = ({ className, ...p }: React.ComponentProps<typeof T.Trigger>) => <T.Trigger className={cn('rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm', className)} {...p} />
export const TabsContent = ({ className, ...p }: React.ComponentProps<typeof T.Content>) => <T.Content className={cn('mt-4', className)} {...p} />

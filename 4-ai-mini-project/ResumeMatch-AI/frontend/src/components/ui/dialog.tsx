import * as D from '@radix-ui/react-dialog'
import * as React from 'react'
import { X } from 'lucide-react'
export function Dialog({ open, onOpenChange, title, description, children }: { open: boolean; onOpenChange: (o: boolean) => void; title: string; description?: string; children: React.ReactNode }) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <D.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border bg-card p-5 text-foreground shadow-xl">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <D.Title className="font-semibold">{title}</D.Title>
              <D.Description className={description ? 'mt-1 text-sm text-muted-foreground' : 'sr-only'}>{description ?? title}</D.Description>
            </div>
            <D.Close aria-label="Close" className="rounded-md p-1 hover:bg-muted"><X className="size-4" /></D.Close>
          </div>
          {children}
        </D.Content>
      </D.Portal>
    </D.Root>
  )
}

import { Component, Suspense, type ReactNode } from 'react'
import { Skeleton } from '@/components/ui/skeleton'

export class ChartPlotBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (this.state.failed) {
      return (
        <div role="status" className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
          Could not load the chart. Reload the page to try again.
        </div>
      )
    }

    return (
      <Suspense fallback={<Skeleton className="h-[280px] w-full rounded-lg" />}>
        {this.props.children}
      </Suspense>
    )
  }
}

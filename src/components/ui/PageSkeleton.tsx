function Bone({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-md bg-[#e6efe9] ${className}`} />;
}

function PageHeader({ wide = 'w-56', sub = 'w-80' }: { wide?: string; sub?: string }) {
  return (
    <div className="mb-6 space-y-2">
      <Bone className="h-3 w-24" />
      <Bone className={`h-8 ${wide} max-w-full`} />
      <Bone className={`h-4 ${sub} max-w-full`} />
    </div>
  );
}

export function PageSkeleton({ title = 'Loading page' }: { title?: string }) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" aria-busy="true" aria-label={title}>
      <PageHeader />
      <div className="grid gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-[#dcebe1] bg-white p-5">
            <div className="flex items-start gap-4">
              <Bone className="h-12 w-12 rounded-xl shrink-0" />
              <div className="flex-1 space-y-2">
                <Bone className="h-4 w-1/3" />
                <Bone className="h-3 w-2/3" />
                <Bone className="h-3 w-1/2" />
              </div>
              <Bone className="h-8 w-20 rounded-lg shrink-0" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ListSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8" aria-busy="true" aria-label="Loading">
      <PageHeader wide="w-48" sub="w-72" />
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-[#dcebe1] bg-white p-4 flex items-center gap-4">
            <Bone className="h-10 w-10 rounded-full shrink-0" />
            <div className="flex-1 min-w-0 space-y-2">
              <Bone className="h-4 w-1/3" />
              <Bone className="h-3 w-2/3" />
            </div>
            <Bone className="h-4 w-16 shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function MarketplaceSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6" aria-busy="true" aria-label="Loading marketplace">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <Bone className="h-3 w-32" />
          <div className="flex items-end gap-2">
            <Bone className="h-9 w-52 max-w-full" />
            <Bone className="h-6 w-24" />
          </div>
        </div>
        <Bone className="h-10 w-36 rounded-xl" />
      </div>
      <div className="bg-white rounded-2xl border border-[#bbf7d0] p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <Bone className="h-12 flex-1 rounded-full" />
          <Bone className="h-10 w-full sm:w-48 rounded-xl" />
        </div>
        <div className="pt-2 border-t border-[#bbf7d0]/60">
          <div className="flex gap-2 overflow-hidden">
            {Array.from({ length: 7 }).map((_, i) => (
              <Bone key={i} className={`h-8 rounded-full shrink-0 ${i === 0 ? 'w-14' : 'w-20'}`} />
            ))}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-[#bbf7d0] bg-white overflow-hidden">
            <div className="aspect-square bg-[#f1f7f3] animate-pulse" />
            <div className="p-4 space-y-2">
              <Bone className="h-4 w-4/5" />
              <Bone className="h-5 w-2/5" />
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-2">
                  <Bone className="h-5 w-5 rounded-full" />
                  <Bone className="h-3 w-16" />
                </div>
                <Bone className="h-3 w-10" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CardGridSkeleton({ title = 'Loading' }: { title?: string }) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6" aria-busy="true" aria-label={title}>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <Bone className="h-3 w-28" />
          <Bone className="h-9 w-56 max-w-full" />
          <Bone className="h-4 w-80 max-w-full" />
        </div>
        <Bone className="h-10 w-36 rounded-xl" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-[#dcebe1] bg-white overflow-hidden">
            <div className="h-40 bg-[#f1f7f3] animate-pulse" />
            <div className="p-4 space-y-2">
              <Bone className="h-5 w-3/4" />
              <Bone className="h-4 w-full" />
              <Bone className="h-4 w-2/3" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function NeedsSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6" aria-busy="true" aria-label="Loading needs">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <Bone className="h-3 w-28" />
          <Bone className="h-9 w-52 max-w-full" />
          <Bone className="h-4 w-80 max-w-full" />
        </div>
        <Bone className="h-10 w-32 rounded-xl" />
      </div>
      <div className="bg-white rounded-2xl border border-[#bbf7d0] p-4 flex flex-col sm:flex-row gap-3">
        <Bone className="h-10 flex-1 rounded-xl" />
        <Bone className="h-10 w-full sm:w-40 rounded-xl" />
        <Bone className="h-10 w-full sm:w-40 rounded-xl" />
      </div>
      <div className="space-y-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-[#dcebe1] bg-white p-5 space-y-3">
            <div className="flex items-center gap-3">
              <Bone className="h-9 w-9 rounded-full" />
              <div className="space-y-1.5 flex-1">
                <Bone className="h-4 w-40" />
                <Bone className="h-3 w-24" />
              </div>
              <Bone className="h-6 w-20 rounded-full" />
            </div>
            <Bone className="h-5 w-3/4" />
            <Bone className="h-4 w-full" />
            <Bone className="h-4 w-2/3" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function TutoringSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6" aria-busy="true" aria-label="Loading tutoring">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <Bone className="h-3 w-28" />
          <Bone className="h-9 w-56 max-w-full" />
          <Bone className="h-4 w-80 max-w-full" />
        </div>
        <Bone className="h-10 w-36 rounded-xl" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-[#dcebe1] bg-white p-5 space-y-4">
            <div className="flex items-center gap-3">
              <Bone className="h-12 w-12 rounded-full" />
              <div className="space-y-2 flex-1">
                <Bone className="h-4 w-2/3" />
                <Bone className="h-3 w-1/2" />
              </div>
            </div>
            <div className="flex gap-2 flex-wrap">
              <Bone className="h-6 w-16 rounded-full" />
              <Bone className="h-6 w-20 rounded-full" />
              <Bone className="h-6 w-14 rounded-full" />
            </div>
            <Bone className="h-4 w-full" />
            <Bone className="h-4 w-4/5" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6" aria-busy="true" aria-label="Loading profile">
      <div className="rounded-2xl border border-[#dcebe1] bg-white overflow-hidden">
        <div className="h-36 sm:h-48 bg-[#edf5f0] animate-pulse" />
        <div className="p-5 sm:p-6 -mt-10 flex flex-col sm:flex-row gap-4 items-start">
          <div className="h-20 w-20 rounded-full border-4 border-white bg-[#e6efe9] animate-pulse" />
          <div className="flex-1 space-y-2 pt-2">
            <Bone className="h-7 w-48 max-w-full" />
            <Bone className="h-4 w-32" />
            <Bone className="h-4 w-64 max-w-full" />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-[#dcebe1] bg-white p-5 space-y-2">
            <Bone className="h-4 w-24" />
            <Bone className="h-8 w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function SafeMapSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6" aria-busy="true" aria-label="Loading safe map">
      <div className="space-y-2">
        <Bone className="h-3 w-24" />
        <Bone className="h-9 w-52 max-w-full" />
        <Bone className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-[#dcebe1] bg-[#f1f7f3] animate-pulse min-h-[420px]" />
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-[#dcebe1] bg-white p-4 space-y-2">
              <Bone className="h-4 w-2/3" />
              <Bone className="h-3 w-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function MessagesSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6" aria-busy="true" aria-label="Loading messages">
      <div className="rounded-2xl border border-[#dcebe1] bg-white overflow-hidden min-h-[70vh] grid grid-cols-1 md:grid-cols-[320px_1fr]">
        <div className="border-r border-[#dcebe1] p-4 space-y-3">
          <Bone className="h-10 w-full rounded-xl" />
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 p-2">
              <Bone className="h-10 w-10 rounded-full shrink-0" />
              <div className="flex-1 space-y-2">
                <Bone className="h-4 w-2/3" />
                <Bone className="h-3 w-full" />
              </div>
            </div>
          ))}
        </div>
        <div className="p-4 flex flex-col">
          <div className="border-b border-[#eef5f0] pb-4 mb-4 flex items-center gap-3">
            <Bone className="h-10 w-10 rounded-full" />
            <Bone className="h-4 w-40" />
          </div>
          <div className="flex-1 space-y-4">
            <Bone className="h-10 w-2/3 rounded-2xl" />
            <Bone className="h-10 w-1/2 rounded-2xl ml-auto" />
            <Bone className="h-10 w-2/5 rounded-2xl" />
          </div>
          <div className="pt-4 mt-4 border-t border-[#eef5f0] flex gap-3">
            <Bone className="h-11 flex-1 rounded-xl" />
            <Bone className="h-11 w-11 rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function OrdersSkeleton() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8" aria-busy="true" aria-label="Loading orders">
      <PageHeader wide="w-40" sub="w-72" />
      <div className="space-y-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-[#dcebe1] bg-white p-5 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-2">
                <Bone className="h-4 w-32" />
                <Bone className="h-3 w-24" />
              </div>
              <Bone className="h-6 w-20 rounded-full" />
            </div>
            <div className="flex items-center gap-3">
              <Bone className="h-14 w-14 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Bone className="h-4 w-2/3" />
                <Bone className="h-3 w-1/3" />
              </div>
              <Bone className="h-5 w-16" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8" aria-busy="true" aria-label="Loading details">
      <Bone className="h-4 w-28 mb-6" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-3">
          <div className="aspect-square rounded-2xl bg-[#f1f7f3] animate-pulse border border-[#dcebe1]" />
          <div className="grid grid-cols-4 gap-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="aspect-square rounded-xl bg-[#edf5f0] animate-pulse" />
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <Bone className="h-4 w-24" />
          <Bone className="h-9 w-4/5" />
          <Bone className="h-7 w-32" />
          <Bone className="h-4 w-full" />
          <Bone className="h-4 w-full" />
          <Bone className="h-4 w-2/3" />
          <div className="pt-4 space-y-3">
            <Bone className="h-12 w-full rounded-xl" />
            <Bone className="h-12 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function FormPageSkeleton() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8" aria-busy="true" aria-label="Loading form">
      <div className="mb-6 space-y-2">
        <Bone className="h-4 w-24" />
        <Bone className="h-8 w-56 max-w-full" />
        <Bone className="h-4 w-72 max-w-full" />
      </div>
      <div className="rounded-2xl border border-[#dcebe1] bg-white p-6 space-y-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <Bone className="h-4 w-28" />
            <Bone className="h-11 w-full rounded-xl" />
          </div>
        ))}
        <div className="flex gap-3 pt-2">
          <Bone className="h-11 w-32 rounded-xl" />
          <Bone className="h-11 w-28 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function AuthFormSkeleton() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-10" aria-busy="true" aria-label="Loading">
      <div className="w-full max-w-md rounded-2xl border border-[#dcebe1] bg-white p-6 sm:p-8 space-y-5">
        <div className="space-y-2 text-center">
          <Bone className="h-8 w-40 mx-auto" />
          <Bone className="h-4 w-56 mx-auto" />
        </div>
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <Bone className="h-4 w-24" />
            <Bone className="h-11 w-full rounded-xl" />
          </div>
        ))}
        <Bone className="h-11 w-full rounded-xl" />
      </div>
    </div>
  );
}

export function SettingsSkeleton() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8" aria-busy="true" aria-label="Loading settings">
      <PageHeader wide="w-40" sub="w-72" />
      <div className="space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-[#dcebe1] bg-white p-5 space-y-4">
            <Bone className="h-5 w-40" />
            <Bone className="h-4 w-full max-w-md" />
            <Bone className="h-10 w-full max-w-sm rounded-xl" />
          </div>
        ))}
      </div>
    </div>
  );
}

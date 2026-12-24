import { Container } from "@/components/common/Container";

export function PageLoading({ compact = false }: { compact?: boolean }) {
  const cards = (
    <div role="status" aria-label="Loading" className="grid animate-pulse gap-6 motion-reduce:animate-none sm:grid-cols-2 xl:grid-cols-3">
      {[0, 1, 2].map((item) => <div key={item} className="h-72 rounded-[26px] bg-black/[0.05]" />)}
    </div>
  );
  return compact ? cards : <Container className="py-16">{cards}</Container>;
}

export function LoadError({ compact = false }: { compact?: boolean }) {
  const message = (
    <div role="alert" className="rounded-[24px] border border-dashed border-black/15 bg-white p-10 text-center text-sm leading-7 text-black/60">
      <p className="m-0">We couldn’t load this right now. Please check your internet and try again.</p>
      <button type="button" onClick={() => window.location.reload()} className="mt-4 inline-flex min-h-11 items-center bg-black px-5 py-3 text-xs font-medium uppercase tracking-[0.1em] text-white">Try again</button>
    </div>
  );
  return compact ? message : <Container className="py-24">{message}</Container>;
}

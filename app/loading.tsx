export default function Loading() {
  return (
    <main
      role="status"
      aria-busy="true"
      className="mx-auto flex min-h-[60vh] w-full max-w-6xl items-center px-5 py-12 sm:px-8"
    >
      <div className="w-full max-w-2xl space-y-5">
        <span className="sr-only">Chargement en cours…</span>
        <div className="ui-skeleton h-12 w-full max-w-xl" />
        <div className="ui-skeleton h-5 w-full max-w-md" />
        <div className="flex gap-3 pt-2">
          <div className="ui-skeleton h-11 w-40 rounded-full" />
          <div className="ui-skeleton h-11 w-36 rounded-full" />
        </div>
      </div>
    </main>
  );
}

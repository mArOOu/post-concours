export default function Loading() {
  return (
    <main
      role="status"
      aria-busy="true"
      className="mx-auto flex min-h-[60vh] w-full max-w-7xl items-center justify-center px-5 py-8 sm:px-8 lg:px-10"
    >
      <div className="ui-surface-elevated w-full max-w-3xl p-6 sm:p-10">
        <span className="sr-only">Chargement en cours…</span>
        <div className="space-y-4">
          <div className="ui-skeleton h-8 w-56 rounded-full" />
          <div className="ui-skeleton h-12 w-full max-w-2xl" />
          <div className="ui-skeleton h-5 w-full max-w-xl" />
          <div className="ui-skeleton h-12 w-44 rounded-full" />
        </div>
      </div>
    </main>
  );
}

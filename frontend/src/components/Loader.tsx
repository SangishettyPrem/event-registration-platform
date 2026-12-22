export default function Loader() {
  return (
    <div
      role="status"
      className="flex min-h-[60vh] flex-col items-center justify-center gap-3"
    >
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />

      <p className="text-sm font-medium text-slate-500">Loading...</p>
    </div>
  );
}

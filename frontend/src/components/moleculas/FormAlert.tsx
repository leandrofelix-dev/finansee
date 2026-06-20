export function FormAlert({ children }: { children: string }) {
  return (
    <div className="badge badge-danger w-full justify-start rounded-lg px-3 py-2.5 text-sm font-normal" role="alert">
      {children}
    </div>
  );
}

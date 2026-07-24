import { LoginForm } from "./form";

// searchParams es asíncrono desde Next 15, y en Next 16 el acceso síncrono ya
// no existe.
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ desde?: string }>;
}) {
  const { desde } = await searchParams;

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-5 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Fit Tracker</h1>
      <p className="mt-2 text-muted">Entra para ver tu peso y tus entrenos.</p>
      <LoginForm desde={desde} />
    </main>
  );
}

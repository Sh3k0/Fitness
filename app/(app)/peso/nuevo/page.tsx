import { WeighInForm } from "../weighin-form";

export default function NuevoPesajePage() {
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Nuevo pesaje</h1>
      <p className="mt-2 text-muted">
        Solo el peso es obligatorio. Deja en blanco lo que no te dé la báscula.
      </p>
      <WeighInForm />
    </>
  );
}

import { redirect } from "next/navigation";

// La raíz no tiene contenido propio: se entra siempre por una de las dos
// pestañas, y Peso es la que se usa a diario.
export default function Home() {
  redirect("/peso");
}

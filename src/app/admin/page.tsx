import { Suspense } from "react";
import { isAdmin, configured } from "@/lib/admin-auth";
import { getStore } from "@/lib/store";
import AdminPanel from "@/components/admin-panel";

async function AdminContent() {
  const authorized = await isAdmin();
  if (!authorized) return <AdminPanel configured={configured()} />;
  try { return <AdminPanel configured initialStore={await getStore()} />; }
  catch { return <main className="admin-unavailable"><h1>Panel no disponible</h1><p>Comprueba la conexión a la base de datos.</p></main>; }
}
export default function AdminPage() { return <Suspense fallback={<main className="admin-unavailable">Cargando panel…</main>}><AdminContent /></Suspense>; }

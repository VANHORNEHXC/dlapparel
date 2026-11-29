import { Suspense } from "react";
import { connection } from "next/server";
import { isAdmin, configured } from "@/lib/admin-auth";
import { getStore } from "@/lib/store";
import AdminPanel from "@/components/admin-panel";

async function AdminContent() {
  await connection();
  const authorized = await isAdmin();
  if (!authorized) return <AdminPanel configured={configured()} />;
  let store;
  try { store = await getStore(); }
  catch { return <main className="admin-unavailable"><h1>Panel no disponible</h1><p>Comprueba la conexión a la base de datos.</p></main>; }
  return <AdminPanel configured initialStore={store} />;
}
export default function AdminPage() { return <Suspense fallback={<main className="admin-unavailable">Cargando panel…</main>}><AdminContent /></Suspense>; }

import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import AdminForm from "@/components/AdminForm";
import { authOptions } from "@/lib/authOptions";

export default async function AdminPage() {
  // ✅ CORRECTO: pasar authOptions para que la sesión se resuelva correctamente
  const session = await getServerSession(authOptions);

  // Si no hay sesión activa, redirigir al login
  if (!session) {
    redirect("/api/auth/signin");
  }

  return (
    <main>
      <AdminForm userName={session.user?.name || "Admin"} />
    </main>
  );
}
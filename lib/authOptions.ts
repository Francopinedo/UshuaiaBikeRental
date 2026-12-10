import type { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";

const ADMIN_EMAILS = ["francopinedo.dev@gmail.com"];

/**
 * Exportamos authOptions para poder reutilizarlas
 * en getServerSession() desde cualquier Server Component o Route Handler.
 */
export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  callbacks: {
    async signIn({ user }) {
      // Solo el email del admin puede acceder al panel
      return ADMIN_EMAILS.includes(user.email || "");
    },
    async session({ session }) {
      // Inyectamos el rol en la sesión
      if (session.user?.email && ADMIN_EMAILS.includes(session.user.email)) {
        (session.user as any).role = "admin";
      }
      return session;
    }
  },
  pages: {
    signIn: "/login",
    error: "/",
  },
};

import { NextAuthOptions } from "next-auth"
import GithubProvider from "next-auth/providers/github"
import CredentialsProvider from "next-auth/providers/credentials"

// JWT sessions: no auth tables needed. The user id is the GitHub account id (token.sub),
// which is also what OWNER_USER_ID holds for the Android app's token.
export const authOptions: NextAuthOptions = {
  providers: [
    GithubProvider({
      clientId: process.env.GITHUB_ID || "",
      clientSecret: process.env.GITHUB_SECRET || "",
    }),
    // One-tap demo for recruiters: a shared sandbox user ("demo") seeded with sample workouts
    // (scripts/seed-demo.mjs). Its data is separate from the owner's; nothing it does touches real data.
    CredentialsProvider({
      id: "demo",
      name: "Demo",
      credentials: {},
      authorize: async () => ({ id: "demo", name: "Demo visitor" }),
    }),
  ],
  session: { strategy: "jwt" },
  callbacks: {
    session: async ({ session, token }) => {
      if (session.user && token.sub) {
        session.user.id = token.sub;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
}

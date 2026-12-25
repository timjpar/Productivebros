import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { q } from "@/lib/db";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Google({ authorization: { params: { prompt: "select_account" } } })],
  session: { strategy: "jwt" },
  trustHost: true,
  pages: { signIn: "/", error: "/" },
  callbacks: {
    signIn: ({ profile }) => Boolean(profile?.sub && profile.email && profile.email_verified),
    async jwt({ token, account, profile }) {
      if (account && profile) {
        const [u] = await q<{ id: string }>(
          `insert into users (google_sub, email, name, image) values ($1, lower($2), $3, $4)
           on conflict (google_sub) do update set email = excluded.email, name = excluded.name, image = excluded.image
           returning id`,
          [profile.sub, profile.email, profile.name || profile.email!.split("@")[0], profile.picture ?? null],
        );
        token.uid = u.id;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.uid as string;
      return session;
    },
  },
});

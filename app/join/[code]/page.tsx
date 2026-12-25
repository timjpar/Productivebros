import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { joinByCode } from "@/app/actions";
import { GoogleButton } from "@/components/ui";
import { APP_NAME } from "@/lib/brand";
import { findGroup, getUser } from "@/lib/data";
import { q } from "@/lib/db";

export const metadata: Metadata = { title: "Join a group", robots: { index: false } };

export default async function Join({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const [g] = await q<{ id: string; name: string }>("select id, name from groups where invite_code = $1", [code]);
  const user = await getUser();
  if (g && user && (await findGroup(g.id, user.id))) redirect(`/g/${g.id}`);
  return (
    <main className="wrap narrow">
      <header className="top"><Link className="brand" href="/">{APP_NAME}</Link></header>
      <section className="card stack">
        {!g ? <>
          <h1>This invite link no longer works</h1>
          <p className="soft">It may have been replaced. Ask the person who sent it for a new one.</p>
          <div><Link className="btn" href="/">Go to {APP_NAME}</Link></div>
        </> : <>
          <h1>Join {g.name}</h1>
          <p className="soft">Everyone in the group sees each other’s weekly goals, yours included.</p>
          {user ? <form action={joinByCode}><input type="hidden" name="code" value={code} /><button className="btn main">Join as {user.name}</button></form>
            : <GoogleButton next={`/join/${code}`} />}
        </>}
      </section>
    </main>
  );
}

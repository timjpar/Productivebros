import type { Metadata } from "next";
import Link from "next/link";
import { cancelInvite, deleteGroup, leaveGroup, removeMember, resetLink } from "@/app/actions";
import { ConfirmButton, InviteEmail, InviteLink, RenameGroup } from "@/components/client";
import { Avatar, Top } from "@/components/ui";
import { getMembers, requireGroup } from "@/lib/data";
import { q } from "@/lib/db";

export const metadata: Metadata = { title: "People" };

export default async function People({ params }: { params: Promise<{ id: string }> }) {
  const { user, group } = await requireGroup((await params).id);
  const [members, invites] = await Promise.all([
    getMembers(group.id, user.id),
    q<{ email: string }>("select email from email_invites where group_id = $1 order by created_at", [group.id]),
  ]);
  const owner = group.role === "owner";
  const id = <input type="hidden" name="group" value={group.id} />;
  return (
    <main className="wrap narrow">
      <Top />
      <div className="stack">
        <p><Link href={`/g/${group.id}`}>← Back to the board</Link></p>
        <h1>People in {group.name}</h1>
        <section className="card">
          <ul className="people">
            {members.map((m) => (
              <li key={m.id}>
                <Avatar name={m.name} image={m.image} />
                <div className="grow"><h2>{m.name}{m.id === user.id && " (you)"}</h2>
                  <p className="soft">{m.role === "owner" ? "Owner, " : ""}{m.goals_per_week} {m.goals_per_week === 1 ? "goal" : "goals"} a week</p></div>
                {owner && m.id !== user.id && (
                  <form action={removeMember}>{id}<input type="hidden" name="user" value={m.id} />
                    <ConfirmButton ask={`Remove ${m.name}? They lose access right away and the invite link changes.`}>Remove</ConfirmButton></form>
                )}
              </li>
            ))}
            {invites.map((i) => (
              <li key={i.email}>
                <div className="grow"><p className="title">{i.email}</p><p className="soft">Invited, hasn’t joined yet</p></div>
                <form action={cancelInvite}>{id}<input type="hidden" name="email" value={i.email} /><button className="btn">Cancel invite</button></form>
              </li>
            ))}
          </ul>
        </section>
        <section className="card stack">
          <h2>Add people</h2>
          <p className="soft">Anyone with this link can sign in with Google and join.</p>
          <InviteLink code={group.invite_code} />
          {owner && <form action={resetLink}>{id}<ConfirmButton className="link" ask="Make a new link? The current one stops working.">Make a new link</ConfirmButton></form>}
          <InviteEmail group={group.id} />
        </section>
        <section className="card stack">
          <h2>This group</h2>
          {owner && <RenameGroup group={group.id} name={group.name} />}
          <div className="row">
            <form action={leaveGroup}>{id}<ConfirmButton ask={members.length === 1 ? "You’re the only one here, so leaving deletes the group and its goals. Leave?" : "Leave this group? You’ll need a new invite to come back."}>Leave group</ConfirmButton></form>
            {owner && <form action={deleteGroup}>{id}<ConfirmButton ask={`Delete ${group.name} and everyone’s goals in it? This can’t be undone.`}>Delete group</ConfirmButton></form>}
          </div>
        </section>
      </div>
    </main>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <main className="wrap narrow">
      <header className="top"><Link className="brand" href="/">{APP_NAME}</Link></header>
      <div className="stack">
        <h1>Privacy</h1>
        <p>{APP_NAME} is a small site for setting weekly goals with friends or colleagues. This is what it keeps and who can see it. Last updated December 29, 2026.</p>
        <section className="card stack">
          <h2>What comes from Google</h2>
          <p>When you sign in, Google gives {APP_NAME} your name, email address, profile picture and an ID number for your account. They’re used to sign you in, show who you are, and match you with invites sent to your email. {APP_NAME} doesn’t ask for your contacts, calendar or anything else in your Google account.</p>
        </section>
        <section className="card stack">
          <h2>What {APP_NAME} stores</h2>
          <p>Those Google details, the groups you’re in, your goals with their categories and whether they’re done, and any email address someone invites to a group. Your browser keeps cookies that sign you in.</p>
        </section>
        <section className="card stack">
          <h2>Who can see it</h2>
          <p>Everyone in a group can see each other’s names, pictures and goals, including past weeks. They can also see email addresses that have been invited but haven’t joined yet. People outside the group can’t see any of this.</p>
          <p>Whoever runs the site can technically read what’s stored. The site runs on Vercel and its database is on Neon. They handle this information to run the site, and may keep ordinary technical logs. {APP_NAME} has no ads or trackers, and your information isn’t sold.</p>
        </section>
        <section className="card stack">
          <h2>Removing your information</h2>
          <p>You can delete your goals at any time while you’re in a group. If you leave, or the owner removes you, the group stops seeing your goals but they stay stored until the group is deleted. Deleting a group deletes every goal in it.</p>
          <p>To have your account deleted, use the support email Google shows for {APP_NAME} on its sign-in screen. You can also disconnect {APP_NAME} in your Google Account settings.</p>
        </section>
      </div>
    </main>
  );
}

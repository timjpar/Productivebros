import Link from "next/link";
export default function NotFound() {
  return <main className="wrap narrow" style={{ paddingTop: "4rem" }}><div className="card stack">
    <h1>Nothing here for you</h1>
    <p className="soft">The page doesn’t exist, or you’re not in that group. Ask someone in it for an invite link.</p>
    <div><Link className="btn" href="/">Go to your groups</Link></div>
  </div></main>;
}

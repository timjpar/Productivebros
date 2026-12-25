"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main className="wrap narrow" style={{ paddingTop: "4rem" }}><div className="card stack">
    <h1>That didn’t load</h1>
    <p className="soft">Check your connection and try again.</p>
    <div><button className="btn main" onClick={reset}>Try again</button></div>
  </div></main>;
}

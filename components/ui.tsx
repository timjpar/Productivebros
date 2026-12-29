import Link from "next/link";
import { login, logout } from "@/app/actions";
import { APP_NAME } from "@/lib/brand";
import { categoryKey } from "@/lib/categories";

export function Avatar({ name, image }: { name: string; image: string | null }) {
  // Google photo hosts refuse requests that carry a referrer.
  // eslint-disable-next-line @next/next/no-img-element
  return image ? <img className="avatar" src={image} alt="" referrerPolicy="no-referrer" />
    : <span className="avatar" aria-hidden>{[...name][0]?.toUpperCase()}</span>;
}

export const Category = ({ name, optional }: { name: string; optional?: boolean }) => <>
  <span className="cat" style={{ "--c": `var(--${categoryKey(name)})` } as React.CSSProperties}>{name}</span>
  {optional && <span className="opt">Optional</span>}
</>;

export const Check = () =>
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m4 10.5 4 4 8-9" /></svg>;

export const Top = () => (
  <header className="top">
    <Link className="brand" href="/">{APP_NAME}</Link>
    <form action={logout}><button className="link">Sign out</button></form>
  </header>
);

export const GoogleButton = ({ next = "/" }: { next?: string }) => (
  <form action={login}>
    <input type="hidden" name="next" value={next} />
    <button className="btn">
      <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
        <path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z" />
        <path fill="#4285F4" d="M47 24.6c0-1.6-.2-3.1-.4-4.6H24v9h12.9c-.6 3-2.2 5.5-4.8 7.2l7.7 6C44.4 38 47 31.8 47 24.6z" />
        <path fill="#FBBC05" d="M10.5 28.6A14.5 14.5 0 0 1 9.8 24c0-1.6.3-3.1.8-4.6l-8-6.2A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.2z" />
        <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-8 6.2C6.5 42.6 14.6 48 24 48z" />
      </svg>
      Continue with Google
    </button>
  </form>
);

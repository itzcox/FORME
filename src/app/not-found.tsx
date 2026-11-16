import Link from "next/link";
export default function NotFound() {
  return (
    <div className="prose">
      <h1>A different direction.</h1>
      <p>We couldn’t find that page.</p>
      <Link className="button" href="/">
        Return to FORME.
      </Link>
    </div>
  );
}

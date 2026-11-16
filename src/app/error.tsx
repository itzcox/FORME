"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="prose">
      <h1>A moment, please.</h1>
      <p>We couldn’t load this page. Please try again.</p>
      <button className="button" onClick={reset}>
        Try again
      </button>
    </div>
  );
}

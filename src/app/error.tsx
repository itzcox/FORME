"use client";
export default function ErrorPage({reset}:{reset:()=>void}) {
  return <div className="page"><h1 className="page-title">Please try again.</h1><p>We couldn’t load this page. Your browser’s shopping bag is still saved.</p><button className="button" onClick={reset}>Try again</button><a className="text-button" href="/">Return home</a></div>;
}

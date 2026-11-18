import Link from "next/link";
export function Footer() {
  return (
    <footer className="footer">
      <div className="footer-top">
        <div>
          <Link href="/" className="footer-mark">
            FORME.
          </Link>
          <p>Wear What Moves You.</p>
        </div>
        <div>
          <h3>Explore</h3>
          <Link href="/women">Women</Link>
          <Link href="/men">Men</Link>
          <Link href="/collections">Collections</Link>
          <Link href="/journal">Journal</Link>
        </div>
        <div>
          <h3>Client care</h3>
          <Link href="/contact">Contact & support</Link>
          <Link href="/shipping-returns">Shipping & returns</Link>
          <Link href="/track-order">Track an order</Link>
          <Link href="/account">Your account</Link>
        </div>
        <div>
          <h3>About FORME.</h3>
          <Link href="/about">Our perspective</Link>
          <Link href="/privacy">Privacy policy</Link>
          <Link href="/terms">Terms of service</Link>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} FORME.</span>
        <span>{process.env.NODE_ENV==='production'?'USD':'United States · Reference prices'}</span>
        {process.env.NODE_ENV!=='production'&&<span>
          Editorial via Unsplash · Clothing references via{" "}
          <a
            href="https://www.asos.com/"
            target="_blank"
            rel="noreferrer"
          >
            ASOS
          </a>
        </span>}
      </div>
    </footer>
  );
}

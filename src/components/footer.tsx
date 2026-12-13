import Link from "next/link";
import "./footer.css";

export default function Footer() {
  return (
    <footer className="site-footer" id="footer">
      <div className="footer-container">
        <div className="footer-brand">
          <Link href="#top" className="footer-logo">
            <span className="footer-logo-mark" aria-hidden="true">
              <i className="bi bi-sparkle" />
            </span>
            goodfinds
          </Link>
          <p>
            Useful, beautiful things picked with a little extra care. A brighter
            everyday starts with a good find.
          </p>
        </div>

        <div className="footer-links-group">
          <h2>Explore</h2>
          <Link href="#products">Shop all finds</Link>
          <Link href="#products">New arrivals</Link>
          <Link href="#top">Back to top</Link>
        </div>

        <div className="footer-note">
          <span>GOOD THINGS, WELL CHOSEN</span>
          <p>Thanks for shopping small and choosing thoughtfully.</p>
          <i className="bi bi-flower1" aria-hidden="true" />
        </div>
      </div>

      <div className="footer-bottom">
        <p>© 2026 Goodfinds Market. All rights reserved.</p>
        <span>Thoughtfully picked for everyday living.</span>
      </div>
    </footer>
  );
}

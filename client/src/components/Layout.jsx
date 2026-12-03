import { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router';
import Navbar from './Navbar.jsx';
import Footer from './Footer.jsx';

// Every page: sticky navbar, the page in <Outlet />, footer.
export default function Layout() {
  const { pathname, hash, state } = useLocation();
  const lastPath = useRef(null); // null on first load -> instant scroll

  // Links like "/#sports" -> scroll to that section; new pages start at the top.
  // Skipped when the navbar's scroll-spy only updated the URL (state.spy) while
  // you were on this page: you're already there. The browser keeps that state in
  // history, so after a refresh or Back from another page we DO scroll.
  // Smooth when moving within the same page.
  useEffect(() => {
    const samePage = lastPath.current === pathname;
    lastPath.current = pathname;
    if (state?.spy && samePage) return;
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: samePage ? 'smooth' : 'instant' });
  }, [pathname, hash]); // eslint-disable-line react-hooks/exhaustive-deps -- state is read, not a trigger

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-brand-500 focus:px-4 focus:py-2 focus:text-on-brand">
        Skip to content
      </a>
      <Navbar />
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

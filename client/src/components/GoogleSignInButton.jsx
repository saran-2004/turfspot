import { useEffect, useRef, useState } from 'react';
import { useAuthProviders, useGoogleLogin } from '../hooks/useAuth.js';
import { Alert } from './ui.jsx';

// "Continue with Google" button (Google Identity Services).
// Google draws the button itself; clicking it opens Google's popup, and Google
// hands us a signed ID token ("credential"). We send that to OUR server
// (POST /api/auth/google), which verifies it before logging anyone in.
// Hidden when the server has no GOOGLE_CLIENT_ID (GET /api/auth/providers).

const GSI_SRC = 'https://accounts.google.com/gsi/client';
let scriptPromise; // load Google's script once per page, only when the button is shown

function loadGoogleScript() {
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = GSI_SRC;
    script.async = true;
    script.onload = () => resolve(window.google);
    script.onerror = () => {
      scriptPromise = undefined; // allow a retry next time
      reject(new Error('Could not load Google sign-in'));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

// text: 'continue_with' | 'signup_with' | 'signin_with' (Google's own wording)
// role: account type if this creates a new account (register page)
export default function GoogleSignInButton({ role = 'PLAYER', text = 'continue_with', onSuccess }) {
  const { data } = useAuthProviders();
  const clientId = data?.google?.clientId;
  const googleLogin = useGoogleLogin();
  const holder = useRef(null);
  const [loadError, setLoadError] = useState(null);

  // Google calls our callback later; refs keep it using the latest role/handler
  const latest = useRef({ role, onSuccess, mutate: googleLogin.mutate });
  latest.current = { role, onSuccess, mutate: googleLogin.mutate };

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;
    loadGoogleScript()
      .then((google) => {
        if (cancelled || !holder.current) return;
        google.accounts.id.initialize({
          client_id: clientId,
          callback: ({ credential }) => {
            const { role: r, onSuccess: done, mutate } = latest.current;
            mutate({ credential, role: r }, { onSuccess: (res) => done?.(res.user, res.created) });
          },
        });
        google.accounts.id.renderButton(holder.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text,
          logo_alignment: 'center',
          width: Math.min(holder.current.offsetWidth || 320, 400), // Google allows up to 400px
        });
      })
      .catch((err) => !cancelled && setLoadError(err.message));
    return () => {
      cancelled = true;
    };
  }, [clientId, text]);

  if (!clientId) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 text-xs font-medium uppercase tracking-wide text-subtle">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>
      {(googleLogin.error || loadError) && <Alert>{googleLogin.error?.message ?? loadError}</Alert>}
      <div className={`flex min-h-11 justify-center transition-opacity ${googleLogin.isPending ? 'pointer-events-none opacity-60' : ''}`}>
        <div ref={holder} className="w-full max-w-[400px] [&>div]:mx-auto" />
      </div>
      {googleLogin.isPending && <p className="text-center text-xs text-subtle">Signing you in…</p>}
    </div>
  );
}

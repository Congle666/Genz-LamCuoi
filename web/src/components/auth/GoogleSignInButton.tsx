import { useEffect, useRef } from "react";

// Nút "Đăng nhập với Google" dùng Google Identity Services (GIS) — không cần npm dep.
// Cần env VITE_GOOGLE_CLIENT_ID (trùng GOOGLE_CLIENT_ID ở backend). Thiếu → ẩn nút.

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
const GIS_SRC = "https://accounts.google.com/gsi/client";

// Có bật Google login không → trang Auth ẩn cả khối social + divider khi chưa cấu hình.
export const hasGoogleAuth = !!CLIENT_ID;

let gisPromise: Promise<void> | null = null;
function loadGis(): Promise<void> {
  if (gisPromise) return gisPromise;
  gisPromise = new Promise<void>((resolve, reject) => {
    const w = window as unknown as { google?: { accounts?: { id?: unknown } } };
    if (w.google?.accounts?.id) return resolve();
    const s = document.createElement("script");
    s.src = GIS_SRC;
    s.async = true;
    s.defer = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Không tải được Google Sign-In"));
    document.head.appendChild(s);
  });
  return gisPromise;
}

interface Props {
  onCredential: (credential: string) => void;
  text?: "signin_with" | "signup_with" | "continue_with";
}

export function GoogleSignInButton({ onCredential, text = "signin_with" }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const cbRef = useRef(onCredential);
  cbRef.current = onCredential;

  useEffect(() => {
    if (!CLIENT_ID) return;
    let cancelled = false;
    loadGis()
      .then(() => {
        if (cancelled || !ref.current) return;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const g = (window as any).google;
        g.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: (resp: { credential: string }) => cbRef.current(resp.credential),
        });
        ref.current.innerHTML = "";
        g.accounts.id.renderButton(ref.current, {
          theme: "outline",
          size: "large",
          width: 320,
          shape: "pill",
          text,
          logo_alignment: "center",
        });
      })
      .catch(() => {
        /* lỗi tải script → bỏ qua, vẫn dùng email được */
      });
    return () => {
      cancelled = true;
    };
  }, [text]);

  if (!CLIENT_ID) return null;
  return <div ref={ref} className="flex justify-center" />;
}

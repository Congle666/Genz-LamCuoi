import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Heart, LogOut, Menu, Settings, User, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Logo } from "@/components/ui/Logo";
import { cn } from "@/lib/cn";

const navItems = [
  { to: "/", label: "Trang chủ", end: true },
  { to: "/services", label: "Dịch vụ" },
];

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate("/");
  };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      "px-4 py-2 rounded-md text-sm font-medium transition-colors",
      isActive
        ? "text-accent-600 dark:text-accent-400 bg-accent-50 dark:bg-accent-500/10"
        : "text-ink-700 dark:text-ink-300 hover:text-accent-600 dark:hover:text-accent-400 hover:bg-cream-100 dark:hover:bg-plum-900"
    );

  return (
    <header className="sticky top-0 z-40 bg-cream-100/85 dark:bg-plum-900/85 backdrop-blur-md border-b border-cream-200 dark:border-plum-700 transition-colors">
      <div className="container-max h-16 flex items-center justify-between">
        <Link to="/" className="group">
          <Logo showTagline />
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>
              {item.label}
            </NavLink>
          ))}
          {isAuthenticated && (
            <>
              <NavLink to="/projects" className={linkClass}>Dự án của tôi</NavLink>
              <NavLink to="/favorites" className={linkClass}>Yêu thích</NavLink>
            </>
          )}
          {(user?.role === "staff" || user?.role === "leader") && (
            <NavLink to="/staff/timesheet" className={linkClass}>Chấm công</NavLink>
          )}
          {isAdmin && (
            <NavLink to="/admin" className={linkClass}>Quản trị</NavLink>
          )}
        </nav>

        <div className="hidden md:flex items-center gap-2">
          <ThemeToggle />
          {isAuthenticated ? (
            <div className="relative">
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-md hover:bg-cream-200 dark:hover:bg-plum-800 transition-colors"
              >
                <span className="w-8 h-8 rounded-full bg-accent-100 dark:bg-accent-500/20 text-accent-700 dark:text-accent-300 flex items-center justify-center text-sm font-semibold">
                  {user?.name.charAt(0).toUpperCase()}
                </span>
                <span className="text-sm font-medium text-ink-700 dark:text-ink-300">
                  {user?.name.split(" ").pop()}
                </span>
              </button>
              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-plum-900 rounded-lg shadow-lg border border-cream-200 dark:border-plum-700 overflow-hidden z-20 animate-fade-in">
                    <div className="px-4 py-3 border-b border-cream-200 dark:border-plum-700">
                      <p className="text-sm font-medium text-ink-900 dark:text-white truncate">{user?.name}</p>
                      <p className="text-xs text-ink-500 truncate">{user?.email}</p>
                    </div>
                    <Link to="/profile" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-ink-700 dark:text-ink-300 hover:bg-cream-100 dark:hover:bg-plum-800">
                      <User className="h-4 w-4" /> Hồ sơ
                    </Link>
                    <Link to="/favorites" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-ink-700 dark:text-ink-300 hover:bg-cream-100 dark:hover:bg-plum-800">
                      <Heart className="h-4 w-4" /> Yêu thích
                    </Link>
                    {isAdmin && (
                      <Link to="/admin/services" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-ink-700 dark:text-ink-300 hover:bg-cream-100 dark:hover:bg-plum-800">
                        <Settings className="h-4 w-4" /> Quản trị
                      </Link>
                    )}
                    <button onClick={handleLogout} className="flex items-center gap-2 w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 border-t border-cream-200 dark:border-plum-700">
                      <LogOut className="h-4 w-4" /> Đăng xuất
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <>
              <Link to="/login"><Button variant="ghost" size="sm">Đăng nhập</Button></Link>
              <Link to="/register"><Button variant="primary" size="sm">Đăng ký</Button></Link>
            </>
          )}
        </div>

        <div className="md:hidden flex items-center gap-1">
          <ThemeToggle />
          <button
            className="p-2 rounded-md hover:bg-cream-200 dark:hover:bg-plum-800 text-ink-700 dark:text-ink-300"
            onClick={() => setOpen((v) => !v)}
            aria-label="Mở menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="md:hidden border-t border-cream-200 dark:border-plum-700 bg-white dark:bg-plum-950">
          <nav className="container-max py-3 flex flex-col gap-1">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setOpen(false)} className={linkClass}>
                {item.label}
              </NavLink>
            ))}
            {isAuthenticated ? (
              <>
                <NavLink to="/projects" onClick={() => setOpen(false)} className="px-3 py-2 rounded-md text-sm text-ink-700 dark:text-ink-300">Dự án của tôi</NavLink>
                <NavLink to="/favorites" onClick={() => setOpen(false)} className="px-3 py-2 rounded-md text-sm text-ink-700 dark:text-ink-300">Yêu thích</NavLink>
                <NavLink to="/profile" onClick={() => setOpen(false)} className="px-3 py-2 rounded-md text-sm text-ink-700 dark:text-ink-300">Hồ sơ</NavLink>
                {isAdmin && (
                  <NavLink to="/admin/services" onClick={() => setOpen(false)} className="px-3 py-2 rounded-md text-sm text-accent-600 dark:text-accent-400">Quản trị</NavLink>
                )}
                <button
                  onClick={() => { setOpen(false); void handleLogout(); }}
                  className="text-left px-3 py-2 rounded-md text-sm text-red-600"
                >
                  Đăng xuất
                </button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setOpen(false)} className="px-3 py-2 rounded-md text-sm text-ink-700 dark:text-ink-300">Đăng nhập</Link>
                <Link to="/register" onClick={() => setOpen(false)} className="px-3 py-2 rounded-md text-sm font-medium text-accent-600">Đăng ký</Link>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}

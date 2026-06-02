import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  Users,
  FolderKanban,
  Star,
  Briefcase,
  UserRound,
  Crown,
  ShieldCheck,
  Wallet,
  LogOut,
  Menu,
  X,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { Logo } from "@/components/ui/Logo";
import { cn } from "@/lib/cn";

const navItems = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/services", label: "Dịch vụ", icon: Package },
  { to: "/admin/users", label: "Người dùng", icon: Users },
  { to: "/admin/projects", label: "Dự án", icon: FolderKanban },
  { to: "/admin/reviews", label: "Đánh giá", icon: Star },
  { to: "/admin/staff", label: "Nhân viên", icon: UserRound },
  { to: "/admin/team-leaders", label: "Trưởng nhóm", icon: Crown },
  { to: "/admin/attendance", label: "Duyệt công", icon: ShieldCheck },
  { to: "/admin/payroll", label: "Kiểm lương", icon: Wallet },
  { to: "/admin/teams", label: "Thiết lập HR", icon: Briefcase },
];

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen flex bg-cream-100 dark:bg-plum-900">
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 w-64 bg-white dark:bg-plum-800 border-r border-cream-200 dark:border-plum-700 flex flex-col transition-transform lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="h-16 flex items-center justify-between px-5 border-b border-cream-200 dark:border-plum-700">
          <Link to="/admin">
            <Logo showTagline />
          </Link>
          <button
            onClick={() => setOpen(false)}
            className="lg:hidden p-2 rounded-md text-ink-600 dark:text-cream-200 hover:bg-cream-100 dark:hover:bg-plum-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          <p className="px-3 pt-2 pb-1 text-[10px] uppercase tracking-widest text-ink-400 dark:text-cream-200/40 font-semibold">
            Quản trị
          </p>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                cn(
                  "group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors",
                  isActive
                    ? "bg-gradient-blush text-white shadow-blush"
                    : "text-ink-700 dark:text-cream-200 hover:bg-cream-100 dark:hover:bg-plum-700"
                )
              }
            >
              <item.icon className="h-5 w-5" />
              <span className="flex-1">{item.label}</span>
              <ChevronRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
            </NavLink>
          ))}

          <div className="pt-6">
            <p className="px-3 pt-2 pb-1 text-[10px] uppercase tracking-widest text-ink-400 dark:text-cream-200/40 font-semibold">
              Khác
            </p>
            <Link
              to="/"
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-ink-700 dark:text-cream-200 hover:bg-cream-100 dark:hover:bg-plum-700 transition-colors"
            >
              <ExternalLink className="h-5 w-5" />
              <span>Về trang chính</span>
            </Link>
          </div>
        </nav>

        <div className="p-3 border-t border-cream-200 dark:border-plum-700">
          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-cream-100 dark:bg-plum-900">
            <span className="w-10 h-10 rounded-full bg-gradient-blush text-white flex items-center justify-center font-bold">
              {user?.name.charAt(0).toUpperCase()}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-ink-900 dark:text-cream-100 truncate">{user?.name}</p>
              <p className="text-xs text-ink-500 dark:text-cream-200/60 truncate">{user?.email}</p>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 rounded-md text-ink-500 dark:text-cream-200/60 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20 transition-colors"
              aria-label="Đăng xuất"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {open && (
        <div
          className="fixed inset-0 z-30 bg-ink-900/40 backdrop-blur-sm lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <div className="flex-1 lg:ml-64 flex flex-col min-h-screen">
        <header className="sticky top-0 z-20 bg-white/85 dark:bg-plum-800/85 backdrop-blur border-b border-cream-200 dark:border-plum-700">
          <div className="h-16 px-4 lg:px-8 flex items-center justify-between">
            <button
              onClick={() => setOpen(true)}
              className="lg:hidden p-2 rounded-md text-ink-700 dark:text-cream-200"
              aria-label="Mở menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden lg:block">
              <p className="script text-2xl text-blush-500 dark:text-blush-300 leading-none">~ Admin Panel ~</p>
              <p className="text-xs text-ink-500 dark:text-cream-200/60 mt-0.5">
                Quản trị website, nhân sự, chấm công và lương
              </p>
            </div>
            <div className="flex items-center gap-2">
              <NotificationBell />
              <ThemeToggle />
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

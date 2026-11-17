"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useState, useEffect } from "react";
import {
  Coffee,
  BarChart2,
  MessageCircle,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  Icon,
  Lock as LockIcon,
  LockOpen as LockOpenIcon,
} from "lucide-react";
import { coffeeBean } from "@lucide/lab";
import { useAuth } from "@/components/AuthProvider";

const ICON_SIZE = 17;
const MOBILE_BREAKPOINT = 768;

interface NavItem {
  href: string;
  label: string;
  renderIcon: (className: string) => React.ReactNode;
  dividerAfter?: boolean;
}

const navItems: NavItem[] = [
  {
    href: "/brews",
    label: "Brews",
    renderIcon: (className) => (
      <Coffee size={ICON_SIZE} className={className} />
    ),
  },
  {
    href: "/beans",
    label: "Beans",
    renderIcon: (className) => (
      <Icon iconNode={coffeeBean} size={ICON_SIZE} className={className} />
    ),
  },
  {
    href: "/recipes",
    label: "Recipes",
    dividerAfter: true,
    renderIcon: (className) => (
      <ChefHat size={ICON_SIZE} className={className} />
    ),
  },
  {
    href: "/analytics",
    label: "Analytics",
    renderIcon: (className) => (
      <BarChart2 size={ICON_SIZE} className={className} />
    ),
  },
  {
    href: "/assistant",
    label: "Assistant",
    renderIcon: (className) => (
      <MessageCircle size={ICON_SIZE} className={className} />
    ),
  },
];
const STORAGE_KEY = "sidebar-collapsed";
export default function Sidebar() {
  const pathname = usePathname();
  const { canEdit, returnToGate } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < MOBILE_BREAKPOINT;
      setIsMobile(mobile);
      if (mobile) {
        setCollapsed(true);
        return;
      }
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored !== null) setCollapsed(stored === "true");
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  useEffect(() => {
    if (isMobile) setCollapsed(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  function toggleCollapsed() {
    if (isMobile) {
      setCollapsed((prev) => !prev);
      return;
    }
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(STORAGE_KEY, String(next));
      return next;
    });
  }

  const modeLabel = canEdit ? "Log out" : "Switch to Log";

  const navContent = (
    <>
      <div
        className={`flex items-center border-b border-accent/15 mb-2 pb-5 ${
          collapsed ? "justify-center px-0" : "justify-between px-5"
        }`}
      >
        {!collapsed && (
          <div>
            <p className="text-base font-display font-medium text-ink">
              Brew tracker
            </p>
            <p className="text-xs text-accent font-sans mt-1">coffee journal</p>
          </div>
        )}
        <button
          onClick={toggleCollapsed}
          className="bg-accent/10 hover:bg-accent/20 rounded-md w-[26px] h-[26px] flex items-center justify-center text-accent transition-colors flex-shrink-0"
        >
          {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>
      </div>
      <div className="flex flex-col py-1">
        {navItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (pathname?.startsWith(`${item.href}/`) ?? false);
          const iconClass = isActive ? "text-ink" : "text-ink/55";
          return (
            <Fragment key={item.href}>
              <Link
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={`relative flex items-center hover:bg-accent/5 transition-colors ${
                  collapsed
                    ? "justify-center py-2.5 px-0"
                    : "gap-2.5 px-5 py-2.5"
                }`}
              >
                <span
                  className="absolute left-0 top-1.5 bottom-1.5 w-0.5 bg-accent-crema transition-opacity"
                  style={{ opacity: isActive ? 1 : 0 }}
                />
                {item.renderIcon(iconClass)}
                {!collapsed && (
                  <span
                    className={`text-sm ${isActive ? "text-ink font-medium" : "text-ink/55"}`}
                  >
                    {item.label}
                  </span>
                )}
              </Link>
              {item.dividerAfter && (
                <div
                  className={`h-px bg-accent/15 my-1.5 ${
                    collapsed ? "mx-3" : "mx-5"
                  }`}
                />
              )}
            </Fragment>
          );
        })}
      </div>

      {/* Access mode: shows whether you're viewing or logging, and lets you
          leave. Returns to the View/Log gate either way. */}
      <div className="mt-auto pt-3">
        <div
          className={`h-px bg-accent/15 mb-2 ${collapsed ? "mx-3" : "mx-5"}`}
        />
        <button
          onClick={returnToGate}
          title={collapsed ? modeLabel : undefined}
          className={`w-full flex items-center text-accent hover:bg-accent/5 transition-colors ${
            collapsed ? "justify-center py-2.5" : "gap-2.5 px-5 py-2.5"
          }`}
        >
          {canEdit ? (
            <LockOpenIcon size={ICON_SIZE} />
          ) : (
            <LockIcon size={ICON_SIZE} />
          )}
          {!collapsed && <span className="text-sm">{modeLabel}</span>}
        </button>
      </div>
    </>
  );

  if (isMobile) {
    return (
      <>
        <nav
          className="flex-shrink-0 flex flex-col py-6 transition-all duration-200"
          style={{
            width: 56,
            background: "linear-gradient(180deg, #382e27 0%, #6b4530 100%)",
          }}
        >
          {collapsed && navContent}
        </nav>

        {!collapsed && (
          <>
            <div
              className="fixed inset-0 bg-black/50 z-40"
              onClick={() => setCollapsed(true)}
            />
            <nav
              className="fixed left-0 top-0 bottom-0 flex flex-col py-6 z-50 transition-all duration-200"
              style={{
                width: 208,
                background: "linear-gradient(180deg, #382e27 0%, #6b4530 100%)",
              }}
            >
              {navContent}
            </nav>
          </>
        )}
      </>
    );
  }

  return (
    <nav
      className="flex-shrink-0 flex flex-col py-6 transition-all duration-200"
      style={{
        width: collapsed ? 56 : 208,
        background: "linear-gradient(180deg, #382e27 0%, #6b4530 100%)",
      }}
    >
      {navContent}
    </nav>
  );
}

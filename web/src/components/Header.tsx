import { type ReactNode, useState } from "react";
import { Home, ListOrdered, Menu, Package, X } from "lucide-react";
import { Link } from "@tanstack/react-router";

export default function Header() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <aside
        className={`fixed top-0 left-0 z-50 flex h-full w-80 transform flex-col bg-gray-950 text-white shadow-2xl transition-transform duration-300 ease-in-out ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-gray-800 p-4">
          <h2 className="text-xl font-bold">Navigation</h2>
          <button
            onClick={() => setIsOpen(false)}
            className="rounded-lg p-2 transition-colors hover:bg-gray-800"
            aria-label="Close menu"
          >
            <X size={24} />
          </button>
        </div>

        <nav className="flex-1 space-y-2 p-4">
          <NavLink
            to="/"
            icon={<Home size={18} />}
            label="Stores"
            onNavigate={() => setIsOpen(false)}
          />
          <NavLink
            to="/products"
            icon={<Package size={18} />}
            label="All Products"
            onNavigate={() => setIsOpen(false)}
          />
          <ExternalLink
            href="https://tanstack.com/router"
            label="TanStack Router"
            icon={<ListOrdered size={18} />}
          />
        </nav>
      </aside>

      {/* Hamburger menu button */}
      <header className="fixed top-4 left-4 z-40">
        <button
          onClick={() => setIsOpen(true)}
          className="rounded-lg bg-gray-950 p-3 text-white shadow-lg transition-colors hover:bg-gray-800"
          aria-label="Open menu"
        >
          <Menu size={24} />
        </button>
      </header>
    </>
  );
}

const NavLink = ({
  to,
  label,
  icon,
  onNavigate,
  params,
}: {
  to: string;
  label: string;
  icon: ReactNode;
  onNavigate: () => void;
  params?: Record<string, unknown>;
}) => (
  <Link
    to={to}
    params={params}
    onClick={onNavigate}
    className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-gray-200 transition hover:bg-gray-900"
    activeProps={{
      className:
        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold text-white bg-cyan-600 hover:bg-cyan-700",
    }}
  >
    {icon}
    <span>{label}</span>
  </Link>
);

const ExternalLink = ({
  href,
  label,
  icon,
}: {
  href: string;
  label: string;
  icon: ReactNode;
}) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-gray-200 transition hover:bg-gray-900"
  >
    {icon}
    <span>{label}</span>
  </a>
);

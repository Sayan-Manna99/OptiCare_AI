import Link from "next/link";
import { Eye } from "lucide-react";
import NavItems from "./auth/NavItems";
import UserDropdown from "./auth/UserDropdown";

function Header({ user }: { user: User }) {
  return (
    <header className="sticky top-0 header">
      <div className="container header-wrapper">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center shrink-0">
            <Eye className="h-4 w-4 text-white" />
          </div>
          <span className="text-sm font-bold text-gray-200 leading-tight group-hover:text-blue-400 transition-colors hidden sm:block">
            EyeDoc
            <br />
            <span className="text-xs font-medium text-gray-500">Retinal OCT Screening</span>
          </span>
        </Link>
        <nav className="hidden md:block">
          <NavItems />
        </nav>
        <UserDropdown user={user} />
      </div>
    </header>
  );
}

export default Header;

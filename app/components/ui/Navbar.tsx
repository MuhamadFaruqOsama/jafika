"use client";

import Image from "next/image";
import Button from "./Button";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft03Icon, Home07Icon, Login02Icon, Menu01Icon } from "@hugeicons/core-free-icons";
import { usePathname } from "next/navigation";
import Link from "next/link";

type NavbarProps = {
  onOpenSettings?: () => void;
  hideLoginButton?: boolean;
  hideAuthAction?: boolean;
  showHomeButton?: boolean;
};

export function Navbar({
  onOpenSettings,
  hideLoginButton,
  hideAuthAction = false,
  showHomeButton,
}: NavbarProps) {
  const pathname = usePathname();
  const isAuthPage =
    pathname.startsWith("/login") ||
    pathname.startsWith("/register");
  const isSharePage = pathname.startsWith("/share");
  const shouldHideLogin = hideLoginButton ?? isAuthPage;
  const shouldShowHome = showHomeButton ?? isSharePage;

  return (
    <nav className="relative flex max-h-[10vh] w-full items-center justify-center bg-pink-500 border-b border-gray-200">
      <div className="absolute left-0 ps-3 md:ps-6 bg-white py-2 rounded-e-full pe-5 md:pe-9">
        <div className="flex items-center justify-between gap-3">
          <Image
            src="/img/tutwuri.png"
            alt="Tut Wuri Handayani"
            width={500}
            height={500}
            className="h-8 md:h-10 w-auto shrink-0 object-contain"
          />
          <Image
            src="/img/unnes.png"
            alt="Universitas Negeri Semarang"
            width={1528}
            height={2037}
            className="h-8 md:h-10 w-auto shrink-0 object-contain"
          />
        </div>
      </div>
      <Image
        src="/icon/logo.png"
        alt="JAFIKA"
        width={250}
        height={250}
        priority
        className="mt-28 w-50 md:mt-14 md:w-62.5"
      />
      <div className="absolute right-3 md:right-6">
        <div className="flex justify-end gap-3">
          {shouldShowHome && (
            <Link className="main-button" href="/">
              <HugeiconsIcon icon={Home07Icon} size={20} strokeWidth={3} />
              <span className="hidden md:block">Beranda</span>
            </Link>
          )}
          {onOpenSettings && (
            <Button variant="main" onClick={onOpenSettings}>
              <HugeiconsIcon icon={Menu01Icon} size={20} strokeWidth={3} />
              <span className="hidden md:block">Menu</span>
            </Button>
          )}
          {!hideAuthAction && !shouldHideLogin && (
            <Link className="main-button" href="/login">
              <HugeiconsIcon icon={Login02Icon} size={20} strokeWidth={3} />
              <span className="hidden md:block">Login</span>
            </Link>
          )}
          {!hideAuthAction && shouldHideLogin && (
            <Link className="main-button" href="/">
              <HugeiconsIcon icon={ArrowLeft03Icon} size={20} strokeWidth={3} />
              <span className="hidden md:block">Back</span>
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}

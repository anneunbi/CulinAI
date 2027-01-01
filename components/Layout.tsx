import Head from 'next/head';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import { useStore } from '../lib/store';

/** How far down the page the menu shrinks. At least the height it loses, so no gap opens under it. */
const SHRINK_AT = 48;

function useScrolled() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const check = () => setScrolled(window.scrollY > SHRINK_AT);
    check();
    window.addEventListener('scroll', check, { passive: true });
    return () => window.removeEventListener('scroll', check);
  }, []);
  return scrolled;
}

function NavLink({ href, onClick, children }: { href: string; onClick?: (event: MouseEvent) => void; children: ReactNode }) {
  const active = useRouter().pathname === href;
  return (
    <Link href={href} onClick={onClick} aria-current={active ? 'page' : undefined} className={`whitespace-nowrap py-3 decoration-2 underline-offset-8 hover:underline ${active ? 'underline' : ''}`}>
      {children}
    </Link>
  );
}

interface Props {
  title: string;
  /** Shown on the lime band under the menu. */
  banner?: ReactNode;
  /** Lets the page below continue the lime band. */
  seamless?: boolean;
  /** What "Upload photo" in the menu does when its page is already open. */
  onUploadPhoto?: () => void;
  children?: ReactNode;
}

export default function Layout({ title, banner, seamless, onUploadPhoto, children }: Props) {
  const scrolled = useScrolled();
  const toBuy = useStore()?.shopping.filter((item) => !item.done).length ?? 0;
  return (
    <div className="relative flex min-h-screen flex-col">
      <Head>
        <title>{title}</title>
      </Head>
      {/* Lime behind the menu's place at the top, so no white shows while the menu changes size. */}
      <div aria-hidden className="no-print absolute inset-x-0 top-0 h-20 bg-lime sm:h-[116px]" />
      {/* The outer box keeps its height, so the page doesn't jump when the menu inside it shrinks. */}
      <header className="no-print pointer-events-none sticky top-0 z-30 h-20 sm:h-[116px]">
        <div className="pointer-events-auto bg-lime/80 backdrop-blur-md">
          <div className={`wrap flex items-center justify-between gap-x-3 motion-safe:transition-[height] motion-safe:duration-200 sm:gap-x-8 ${scrolled ? 'h-14 sm:h-[72px]' : 'h-20 sm:h-[116px]'}`}>
            <Link href="/" aria-label="CulinAI home" className="block shrink-0">
              <Image src="/CulinAI-logo.png" alt="CulinAI" width={120} height={84} priority className={`w-auto motion-safe:transition-[height] motion-safe:duration-200 ${scrolled ? 'h-9 sm:h-14' : 'h-12 sm:h-[84px]'}`} />
            </Link>
            <nav aria-label="Main" className="flex gap-x-2.5 text-[13px] font-semibold min-[360px]:gap-x-4 min-[360px]:text-base sm:gap-x-7 sm:text-lg">
              <NavLink
                href="/"
                onClick={(event) => {
                  if (!onUploadPhoto || event.metaKey || event.ctrlKey || event.shiftKey) return;
                  event.preventDefault();
                  onUploadPhoto();
                }}
              >
                Upload photo
              </NavLink>
              <NavLink href="/saved">Saved</NavLink>
              <NavLink href="/shopping">Shopping<span className="max-sm:sr-only"> list</span>{toBuy > 0 && ` (${toBuy})`}</NavLink>
            </nav>
          </div>
        </div>
      </header>
      <div className={`print-plain bg-lime ${seamless ? '' : 'border-b-4 border-leaf'}`}>
        {banner}
      </div>
      <main className="flex-1">{children}</main>
      <footer className="no-print bg-leaf text-white">
        <div className="wrap flex flex-wrap justify-between gap-x-8 gap-y-3 py-7 text-[17px]">
          <span>Made for food lovers everywhere</span>
          <span className="flex flex-wrap gap-x-7 gap-y-2">
            <a href="https://github.com/anneunbi/CulinAI/issues" className="hover:underline">Contact us</a>
            <Link href="/privacy" className="hover:underline">Your photos and privacy</Link>
          </span>
        </div>
      </footer>
    </div>
  );
}

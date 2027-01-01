import Head from 'next/head';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/router';
import type { ReactNode } from 'react';
import { useStore } from '../lib/store';

function NavLink({ href, children }: { href: string; children: ReactNode }) {
  const active = useRouter().pathname === href;
  return (
    <Link href={href} aria-current={active ? 'page' : undefined} className={`py-3 decoration-2 underline-offset-8 hover:underline ${active ? 'underline' : ''}`}>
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
  children?: ReactNode;
}

export default function Layout({ title, banner, seamless, children }: Props) {
  const toBuy = useStore()?.shopping.filter((item) => !item.done).length ?? 0;
  return (
    <div className="flex min-h-screen flex-col">
      <Head>
        <title>{title}</title>
      </Head>
      <div className={`print-plain bg-lime ${seamless ? '' : 'border-b-4 border-leaf'}`}>
        <header className="wrap no-print flex flex-wrap items-center justify-between gap-x-8 gap-y-1 py-4">
          <Link href="/" aria-label="CulinAI home" className="block">
            <Image src="/CulinAI-logo.png" alt="CulinAI" width={120} height={84} priority className="h-16 w-auto sm:h-[84px]" />
          </Link>
          <nav aria-label="Main" className="flex gap-6 text-lg font-semibold sm:gap-7">
            <NavLink href="/saved">Saved</NavLink>
            <NavLink href="/shopping">Shopping list{toBuy > 0 && ` (${toBuy})`}</NavLink>
          </nav>
        </header>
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

import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { cookies } from 'next/headers'
import { SiteHeader } from '@/components/site/site-header'
import { SiteFooter } from '@/components/site/site-footer'
import { RevealObserver } from '@/components/site/reveal-observer'
import { site } from '@/lib/site'
import { PREVIEW_COOKIE } from '@/lib/site-content/preview-protection'
import { getSiteContent } from '@/lib/site-content/site-content'
import { navItems as defaultNavItems, type NavItem } from '@/lib/site'
import { getEnabledLocales, getRequestLocale } from '@/lib/site-locales'
import { LocaleProvider } from '@/components/site/locale-provider'
import './globals.css'

const geistSans = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: 'Automotive Seat Assemblies, Frames and Molded Foam | Jinxin',
    template: '%s | Zhoushan Jinxin Auto Parts',
  },
  description:
    'Zhoushan Jinxin Auto Parts Co., Ltd. makes automotive seat assemblies, seat frames and molded foam components. Browse the product range and send your requirements.',
  applicationName: site.name,
  robots: { index: true, follow: true, 'max-image-preview': 'large' },
  openGraph: {
    type: 'website',
    siteName: site.name,
    title: 'Automotive Seating, From Structure to Assembly',
    description: 'Seat assemblies, seat frames and molded foam components from Zhoushan Jinxin Auto Parts.',
    url: site.url,
    images: [{ url: '/catalog/cutouts/product-row-7.webp', alt: 'Automotive seat assembly' }],
  },
  icons: { icon: '/icon.png', apple: '/apple-icon.png' },
}

export const viewport: Viewport = {
  themeColor: '#f8f6f3',
  width: 'device-width',
  initialScale: 1,
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = await getRequestLocale()
  const enabledLocales = await getEnabledLocales()
  const isPreview = (await cookies()).has(PREVIEW_COOKIE)
  let snapshot: Awaited<ReturnType<typeof getSiteContent>> = null
  let previewError = false
  try {
    snapshot = await getSiteContent(locale)
  } catch (error) {
    if (!isPreview) throw error
    previewError = true
  }
  const navigation = snapshot?.pages.find((page) => page.path === '/')?.modules.find((module) => module.type === 'navigation')
  const rows = navigation?.values.links
  const navItems: NavItem[] | undefined = Array.isArray(rows) ? rows.map((row) => {
    if (!row || typeof row !== 'object') throw new Error('Invalid published navigation row')
    const item = row as Record<string, unknown>
    if (typeof item.id !== 'string' || typeof item.label !== 'string' || typeof item.href !== 'string') throw new Error('Invalid published navigation link')
    const baseline = defaultNavItems.find((entry) => entry.href === item.href)
    return { id: item.id, label: item.label, href: item.href, ...(baseline?.children ? { children: baseline.children } : {}) }
  }) : undefined
  return (
    <html lang={locale} suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable}`}>
      <body className="bg-paper font-sans text-ink antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-sm focus:bg-ink focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to content
        </a>
        {isPreview && (
          <div className="flex items-center justify-between gap-4 bg-jx-deep px-5 py-2 text-sm text-white md:px-10">
            <span>Content preview · changes are not public</span>
            <form action="/api/site-content/exit-preview" method="post">
              <button type="submit" className="rounded-sm border border-white/80 px-3 py-1 font-semibold hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                Exit preview
              </button>
            </form>
          </div>
        )}
        <LocaleProvider locale={locale} enabled={enabledLocales}>
        <SiteHeader items={navItems} styles={navigation?.styles} />
        <main id="main">
          {previewError ? (
            <section className="mx-auto max-w-2xl px-5 py-20 md:px-10">
              <h1 className="text-3xl font-semibold tracking-tight">Preview expired or unavailable</h1>
              <p className="mt-4 leading-relaxed text-ink-soft">Exit preview and return to the public site. You can start a new preview from the admin.</p>
              <form action="/api/site-content/exit-preview" method="post" className="mt-8">
                <button type="submit" className="rounded-sm bg-jx px-5 py-3 font-semibold text-white hover:bg-jx-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jx">
                  Exit preview
                </button>
              </form>
            </section>
          ) : children}
        </main>
        <SiteFooter items={navItems} />
        <RevealObserver />
        </LocaleProvider>
        <noscript>
          <style>{`[data-reveal]{opacity:1!important;transform:none!important}`}</style>
        </noscript>
        {process.env.NODE_ENV === 'production' && !isPreview && <Analytics />}
        <script
          async
          src={`https://admin.globle-trade.com/api/public/analytics.js?tenantId=${encodeURIComponent(process.env.NEXT_PUBLIC_TENANT_ID || "d189a65a-480c-4800-ab12-ac21a9d724d7")}`}
        />
      </body>
    </html>
  )
}

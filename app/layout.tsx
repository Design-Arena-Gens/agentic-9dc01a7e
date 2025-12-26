export const metadata = {
  title: 'Wishfin Voice Sales Agent',
  description: 'AI-powered Hindi voice sales agent for loan services',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="hi">
      <body style={{ margin: 0, padding: 0 }}>{children}</body>
    </html>
  )
}

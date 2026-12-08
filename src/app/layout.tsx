import './globals.css'

export const metadata = {
  title: 'Raincaster',
  description: 'Raincaster App',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="font-sans">{children}</body>
    </html>
  )
}

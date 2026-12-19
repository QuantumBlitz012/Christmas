import '@fontsource-variable/bricolage-grotesque/wght.css';
import '@fontsource/grandstander/600.css';
import '@fontsource/grandstander/800.css';
import './globals.css';

export const metadata = {
  title: 'Hang a message on my tree',
  description: 'Leave me a Christmas wish, or something you never said. Take home a fortune for 2027.',
  openGraph: {
    title: 'Hang a message on my tree',
    description: 'Leave me a Christmas wish, or something you never said. Take home a fortune for 2027.',
    type: 'website',
  },
};

export const viewport = { themeColor: '#070b24' };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

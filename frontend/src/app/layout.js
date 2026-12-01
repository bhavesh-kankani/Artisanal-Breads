import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { WalletProvider } from '@/context/WalletContext';
import { CartProvider } from '@/context/CartContext';
import AuthModal from '@/components/AuthModal';
import WalletModal from '@/components/WalletModal';

export const metadata = {
  title: 'The Artisanal Bakery | Dawn Ferment & Morning Drop',
  description:
    'Slow-fermented sourdoughs and viennoiserie, baked at 3:00 AM and dropped warm on your doorstep by 6:30 AM.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col font-sans bg-cream-parchment text-charcoal-900 selection:bg-crust-200 selection:text-crust-900">
        <AuthProvider>
          <WalletProvider>
            <CartProvider>
              {children}
              <AuthModal />
              <WalletModal />
            </CartProvider>
          </WalletProvider>
        </AuthProvider>
      </body>
    </html>
  );
}

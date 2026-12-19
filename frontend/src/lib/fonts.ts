import { Cormorant_Garamond, Inter, Noto_Sans_Devanagari, Tiro_Devanagari_Hindi } from 'next/font/google';

export const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-cormorant',
  display: 'swap',
});

export const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const tiroHindi = Tiro_Devanagari_Hindi({
  subsets: ['devanagari'],
  weight: ['400'],
  variable: '--font-tiro-hindi',
  display: 'swap',
});

export const notoHindi = Noto_Sans_Devanagari({
  subsets: ['devanagari'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-hindi',
  display: 'swap',
});

export const fontVariables = [
  cormorant.variable,
  inter.variable,
  tiroHindi.variable,
  notoHindi.variable,
].join(' ');

/** Two VistaPrint carts for trying the comparison. The prices are ones VistaPrint's cart showed in December 2026. Reading them from the picture is simulated. */
import type { CartItem } from './draft';

export type SampleCart = 'mug' | 'both';

const MUG: CartItem = { key: 0, name: 'Custom mug', quantity: 1, fullPrice: 16_29, price: 9_77 };
const BAGS: CartItem = {
  key: 1,
  name: 'Canvas tote bags',
  quantity: 50,
  fullPrice: 154_49,
  price: 154_49,
};

interface Sample {
  items: CartItem[];
  image: { src: string; alt: string; width: number; height: number };
}

export const SAMPLE_CARTS: Record<SampleCart, Sample> = {
  mug: {
    items: [MUG],
    image: {
      src: '/cart/sample-mug.webp',
      alt: 'Sample VistaPrint cart with a custom mug',
      width: 860,
      height: 1071,
    },
  },
  both: {
    items: [MUG, BAGS],
    image: {
      src: '/cart/sample-both.webp',
      alt: 'Sample VistaPrint cart with a custom mug and 50 canvas tote bags',
      width: 860,
      height: 1265,
    },
  },
};

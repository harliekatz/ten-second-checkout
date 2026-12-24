/** The categories, named the way a shopper would say them. */
import { AirplaneTilt } from '@phosphor-icons/react/dist/csr/AirplaneTilt';
import { Basketball } from '@phosphor-icons/react/dist/csr/Basketball';
import { BookOpen } from '@phosphor-icons/react/dist/csr/BookOpen';
import { Briefcase } from '@phosphor-icons/react/dist/csr/Briefcase';
import { Car } from '@phosphor-icons/react/dist/csr/Car';
import { Couch } from '@phosphor-icons/react/dist/csr/Couch';
import { CurrencyBtc } from '@phosphor-icons/react/dist/csr/CurrencyBtc';
import { DeviceMobile } from '@phosphor-icons/react/dist/csr/DeviceMobile';
import { ForkKnife } from '@phosphor-icons/react/dist/csr/ForkKnife';
import { Gift } from '@phosphor-icons/react/dist/csr/Gift';
import { GraduationCap } from '@phosphor-icons/react/dist/csr/GraduationCap';
import { Heartbeat } from '@phosphor-icons/react/dist/csr/Heartbeat';
import { Laptop } from '@phosphor-icons/react/dist/csr/Laptop';
import { PawPrint } from '@phosphor-icons/react/dist/csr/PawPrint';
import { ShoppingBag } from '@phosphor-icons/react/dist/csr/ShoppingBag';
import { Sparkle } from '@phosphor-icons/react/dist/csr/Sparkle';
import { TShirt } from '@phosphor-icons/react/dist/csr/TShirt';
import { Wallet } from '@phosphor-icons/react/dist/csr/Wallet';

export const CATEGORIES = [
  ['Apparel', 'Clothing & shoes', TShirt],
  ['Beauty', 'Beauty', Sparkle],
  ['Food', 'Food & delivery', ForkKnife],
  ['Home', 'Home', Couch],
  ['Health', 'Health', Heartbeat],
  ['Electronics', 'Electronics', DeviceMobile],
  ['Travel', 'Travel', AirplaneTilt],
  ['Pets', 'Pets', PawPrint],
  ['Hobbies', 'Gifts & crafts', Gift],
  ['Sports', 'Sports & outdoors', Basketball],
  ['Shopping', 'Marketplaces', ShoppingBag],
  ['Business', 'Office & business', Briefcase],
  ['Entertainment', 'Books & events', BookOpen],
  ['Automotive', 'Automotive', Car],
  ['Software', 'Software', Laptop],
  ['Education', 'Education', GraduationCap],
  ['Finance', 'Finance', Wallet],
  ['Crypto', 'Crypto', CurrencyBtc],
] as const;
export const categoryName = (id: string) =>
  CATEGORIES.find(([category]) => category === id)?.[1] ?? id;

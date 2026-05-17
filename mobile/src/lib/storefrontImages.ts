import { ImageSourcePropType } from 'react-native';

const storefrontImages: Record<string, ImageSourcePropType> = {
  'esperanceh20-bingerville': require('../../assets/stores/ESPERANCEH20_BINGERVILLE.png'),
  'esperanceh20-kenya': require('../../assets/stores/ESPERANCEH20_KENYA.png'),
  'siege-esperanceh20-songon': require('../../assets/stores/ESPERANCEH20_SIEGE_SONGON.png'),
};

export function getStorefrontImage(storeSlug?: string | null): ImageSourcePropType | null {
  if (!storeSlug) return null;
  return storefrontImages[storeSlug] ?? null;
}

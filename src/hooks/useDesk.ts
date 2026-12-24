import { useWindowDimensions } from 'react-native';

/** Wide enough for the side navigation and two columns: laptops, and tablets on their side. */
export const DESK = 1000;
export const useDesk = () => useWindowDimensions().width >= DESK;

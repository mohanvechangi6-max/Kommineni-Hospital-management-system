import { useQuery } from '@tanstack/react-query';
import { fetchHomepageData } from '../services/api';

/** All published website content. Every public page shares this one cached request. */
export const useHomepage = () =>
  useQuery({ queryKey: ['public-homepage'], queryFn: fetchHomepageData, staleTime: 60_000 });

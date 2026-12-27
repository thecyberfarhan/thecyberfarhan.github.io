import type { APIRoute } from 'astro';
import { ogCardImage, type OgCardInput } from '../../../lib/og-card';
import { paths, jpeg } from '../../../lib/og-cards';

export const getStaticPaths = paths.projects;
export const GET: APIRoute = async ({ props }) => jpeg(await ogCardImage(props as OgCardInput));

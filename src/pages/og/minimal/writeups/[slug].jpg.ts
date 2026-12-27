import type { APIRoute } from 'astro';
import { minimalSteps } from '../../../../lib/og-card-minimal';
import { paths, jpeg } from '../../../../lib/og-cards';

export const getStaticPaths = paths.minimalWriteups;
export const GET: APIRoute = async ({ props }) => jpeg(await minimalSteps(props.top, props.steps));

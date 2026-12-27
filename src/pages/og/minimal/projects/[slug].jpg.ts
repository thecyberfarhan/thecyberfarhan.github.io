import type { APIRoute } from 'astro';
import { minimalName } from '../../../../lib/og-card-minimal';
import { paths, jpeg } from '../../../../lib/og-cards';

export const getStaticPaths = paths.minimalProjects;
export const GET: APIRoute = async ({ props }) => jpeg(await minimalName(props.name, props.line));

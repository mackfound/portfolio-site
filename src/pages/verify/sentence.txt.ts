import type { APIRoute } from "astro";
import { verify } from "../../copy";

// The sentence on /verify/ as a file of its own, so it has a line in the signed manifest.
export const GET: APIRoute = () => new Response(verify.sentence);

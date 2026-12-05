import { json, redirect, type HeadersFunction, type LoaderFunctionArgs, type MetaFunction } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import SiteNav from "../components/site-nav";
import WorkLoader from "../components/work/work-loader";
import WorkPage from "../components/work/work-page";
import { getWorkPageContent } from "../content/loaders.server";
import { pageMeta } from "../lib/page-meta";
import { PAGES } from "../lib/site";
import { legacyViewTarget } from "../utils/nav";

export const meta: MetaFunction = () => pageMeta(PAGES.work);

export const headers: HeadersFunction = ({ loaderHeaders }) => ({
  "Cache-Control": loaderHeaders.get("Cache-Control") ?? "private, no-cache",
});

// The one work page. Round 5 linked its views as `/work?view=long`, `short` and `clients`: they all go to the page itself.
export async function loader({ request }: LoaderFunctionArgs) {
  const target = legacyViewTarget(new URL(request.url).search);
  if (target) return redirect(target, 301);

  const workPageContent = await getWorkPageContent();

  return json(
    {
      ...workPageContent,
    },
    {
      headers: {
        "Cache-Control": "private, max-age=900",
      },
    },
  );
}

export default function Work() {
  const { work, navigationItems, socialLinks } = useLoaderData<typeof loader>();

  return (
    <>
      <WorkLoader />
      <WorkPage work={work} socialLinks={socialLinks} />
      <SiteNav items={navigationItems} socialLinks={socialLinks} />
    </>
  );
}

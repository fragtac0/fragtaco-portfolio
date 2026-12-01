import { redirect } from "@remix-run/node";

// The short form wall is gone: its shorts are on the work page.
export function loader() {
  return redirect("/work", 301);
}

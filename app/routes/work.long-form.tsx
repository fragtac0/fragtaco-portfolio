import { redirect } from "@remix-run/node";

// The long form wall is gone: its videos are on the work page.
export function loader() {
  return redirect("/work", 301);
}

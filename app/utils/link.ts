export function isExternalHref(href: string) {
  return /^https?:\/\//i.test(href);
}

export function externalLinkProps(href: string) {
  return isExternalHref(href)
    ? { rel: "noopener noreferrer", target: "_blank" }
    : {};
}

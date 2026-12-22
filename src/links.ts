/** Whether a link from content is an ordinary web address (http or https), not javascript:, data: or the like. */
export const isWebLink = (url: string) => /^https?:\/\//i.test(url)

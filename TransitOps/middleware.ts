export { default } from "next-auth/middleware";

export const config = {
  matcher: ["/((?!api/auth|login|admin/verify|forgot-password|register|_next|favicon.ico).*)"],
};
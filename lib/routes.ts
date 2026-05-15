export const ROUTES = {
  home: "/",
  chat: "/chat",
  image: "/image",
  transcript: "/transcript",
  downloader: "/downloader",
  spotify: "/spotify",
  search: "/chat",
  upload: "/chat",
  history: "/history",
  dashboard: "/dashboard",
  billing: "/billing",
  pricing: "/pricing",
  admin: "/admin",
  user: "/user",
  settings: "/settings",
  login: "/login",
  signup: "/signup",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
} as const;

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];

export const TOOL_ROUTES = [
  ROUTES.chat,
  ROUTES.image,
  ROUTES.transcript,
  ROUTES.downloader,
  ROUTES.spotify,
];

export const ACTIVITY_ROUTE_MAP: Record<string, AppRoute> = {
  chat: ROUTES.chat,
  image: ROUTES.image,
  transcript: ROUTES.transcript,
  download: ROUTES.downloader,
  spotify: ROUTES.spotify,
  search: ROUTES.chat,
  upload: ROUTES.chat,
};

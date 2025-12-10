export const novuConfig = {
  applicationIdentifier: process.env.NEXT_PUBLIC_NOVU_APP_ID ?? "",
  subscriberId: process.env.NEXT_PUBLIC_NOVU_SUBSCRIBER_ID ?? "",
  backendUrl: process.env.NEXT_PUBLIC_NOVU_BACKEND_URL ?? "https://api.novu-staging.co",
  socketUrl: process.env.NEXT_PUBLIC_NOVU_SOCKET_URL ?? "wss://socket.novu-staging.co",
};

import { onRequestGet as __api_image_ts_onRequestGet } from "D:\\naoto\\programming\\heisei_breakout\\functions\\api\\image.ts"

export const routes = [
    {
      routePath: "/api/image",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_image_ts_onRequestGet],
    },
  ]
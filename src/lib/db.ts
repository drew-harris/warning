import { init, setInstantWarningsEnabled } from "@instantdb/react";
import schema from "../instant.schema";

setInstantWarningsEnabled(false);
export const db = init({
  appId: process.env.BUN_PUBLIC_INSTANT_APP_ID!,
  schema,
  useDateObjects: true,
});

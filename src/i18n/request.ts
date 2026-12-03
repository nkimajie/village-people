import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { buildRequestConfig } from "./requestConfig";

export default getRequestConfig(async () => {
  const store = await cookies();
  return buildRequestConfig((name) => store.get(name)?.value);
});

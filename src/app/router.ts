import { useEffect, useState } from "react";

// 簡單的 hash 路由（GitHub Pages 沒有伺服器端路由）
// #/ 封面、#/expenses 日常記帳、#/review 記帳回顧、#/trips 旅程目錄、#/trips/<id> 旅程紀錄、#/settings 設定
export type Route =
  | { name: "cover" }
  | { name: "ledger" }
  | { name: "review" }
  | { name: "trips" }
  | { name: "trip"; id: string }
  | { name: "settings" };

function parse(hash: string): Route {
  const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  if (parts[0] === "trips" && parts[1]) return { name: "trip", id: parts[1] };
  if (parts[0] === "trips") return { name: "trips" };
  if (parts[0] === "expenses") return { name: "ledger" };
  if (parts[0] === "review") return { name: "review" };
  if (parts[0] === "settings") return { name: "settings" };
  return { name: "cover" };
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parse(window.location.hash));
  useEffect(() => {
    const onChange = () => {
      setRoute(parse(window.location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}

export const go = (path: string) => {
  window.location.hash = path;
};

import { useEffect, useState } from "react";

export type RealtimeStatus = "connecting" | "connected" | "offline";

export function useRealtimeStatus() {
  const [status, setStatus] = useState<RealtimeStatus>("connecting");

  useEffect(() => {
    const handleOnline = () => setStatus("connected");
    const handleOffline = () => setStatus("offline");

    setStatus(navigator.onLine ? "connected" : "offline");

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return status;
}



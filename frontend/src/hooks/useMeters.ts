import { useEffect, useState } from "react";
import { energyApi } from "../services/api";
import type { EnergyMeter } from "../types";

/** Load accessible energy meters and maintain an auto-selected active meter id. */
export function useMeters() {
  const [meters, setMeters] = useState<EnergyMeter[]>([]);
  const [selectedMeterId, setSelectedMeterId] = useState<number | undefined>(undefined);
  const [loadingMeters, setLoadingMeters] = useState(true);

  useEffect(() => {
    let active = true;
    energyApi
      .getMeters()
      .then((res) => {
        if (!active) return;
        const list: EnergyMeter[] = res.data.results || res.data || [];
        setMeters(list);
        if (list.length > 0) {
          setSelectedMeterId((prev) => prev ?? list[0].id);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingMeters(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return { meters, selectedMeterId, setSelectedMeterId, loadingMeters };
}

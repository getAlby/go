import { useAppStore } from "lib/state/appStore";
import { useMemo } from "react";
import useSWR from "swr";
import { createNwcFetcher, getWalletCacheKey } from "~/lib/createNwcFetcher";

const fetcher = createNwcFetcher(async (nwcClient) => {
  const balance = await nwcClient.getBalance();
  return balance;
});

export function useBalance() {
  const nwcClient = useAppStore((store) => store.nwcClient);
  const selectedWalletId = useAppStore((store) => store.selectedWalletId);
  const walletKey = useMemo(
    () => getWalletCacheKey(nwcClient, selectedWalletId),
    [nwcClient, selectedWalletId],
  );
  return useSWR(
    walletKey ? `getBalance?wallet=${encodeURIComponent(walletKey)}` : null,
    fetcher,
  );
}

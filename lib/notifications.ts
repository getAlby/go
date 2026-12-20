import { Platform } from "react-native";
import { NOSTR_API_URL } from "~/lib/constants";
import { errorToast } from "~/lib/errorToast";
import {
  removeWalletInfo,
  storeWalletInfo,
  WalletInfo,
} from "~/lib/notificationsNativeStorage";
import { useAppStore, type Wallet } from "~/lib/state/appStore";
import {
  computeSharedSecret,
  getConversationKey,
  getPubkeyFromNWCUrl,
} from "~/lib/utils";

function resolveWalletId(
  wallet: Wallet,
  fallbackWalletId: number,
): number | undefined {
  const wallets = useAppStore.getState().wallets;

  const refIndex = wallets.indexOf(wallet);
  if (refIndex !== -1) {
    return refIndex;
  }

  const atFallback = wallets[fallbackWalletId];
  if (
    atFallback &&
    wallet.nostrWalletConnectUrl &&
    atFallback.nostrWalletConnectUrl === wallet.nostrWalletConnectUrl &&
    (!wallet.pushId || atFallback.pushId === wallet.pushId)
  ) {
    return fallbackWalletId;
  }

  if (wallet.pushId) {
    const pushIdIndex = wallets.findIndex(
      (w) =>
        w.pushId === wallet.pushId &&
        (!wallet.nostrWalletConnectUrl ||
          w.nostrWalletConnectUrl === wallet.nostrWalletConnectUrl),
    );
    if (pushIdIndex !== -1) {
      return pushIdIndex;
    }
  }

  if (wallet.nostrWalletConnectUrl) {
    const urlIndex = wallets.findIndex(
      (w) => w.nostrWalletConnectUrl === wallet.nostrWalletConnectUrl,
    );
    if (urlIndex !== -1) {
      return urlIndex;
    }
  }

  return undefined;
}

export async function registerWalletNotifications(
  wallet: Wallet,
  walletId: number,
) {
  try {
    if (!(wallet.nwcCapabilities || []).includes("notifications")) {
      throw new Error(`${wallet.name} does not have notifications capability`);
    }

    const initialWalletId = resolveWalletId(wallet, walletId);
    if (initialWalletId === undefined) {
      return;
    }

    const nwcClient = useAppStore.getState().getNWCClient(initialWalletId);
    if (!nwcClient) {
      return;
    }

    const walletServiceInfo = await nwcClient.getWalletServiceInfo();
    const isNip44 = walletServiceInfo.encryptions.includes("nip44_v2");

    const pushToken = useAppStore.getState().expoPushToken;
    if (!pushToken) {
      throw new Error("Push token is not set");
    }

    const body = {
      pushToken,
      relayUrl: nwcClient.relayUrls[0], // TODO: support multiple relays in http-nostr
      connectionPubkey: nwcClient.publicKey,
      walletPubkey: nwcClient.walletPubkey,
      isIOS: Platform.OS === "ios",
      // This is for http-nostr to know the encryption
      // TODO: replace with nip44 flag
      ...(isNip44 ? { version: "1.0" } : {}),
    };

    const response = await fetch(`${NOSTR_API_URL}/nip47/notifications/push`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Accept-encoding": "gzip, deflate",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (response.ok) {
      const responseData = await response.json();
      const currentWalletId = resolveWalletId(wallet, walletId);
      if (currentWalletId !== undefined) {
        useAppStore.getState().updateWallet(
          {
            pushId: responseData.subscriptionId,
          },
          currentWalletId,
        );
      }
    } else {
      throw new Error(`Error: ${response.status} ${response.statusText}`);
    }

    const walletData: WalletInfo = {
      name: wallet.name ?? "",
      sharedSecret: isNip44
        ? getConversationKey(nwcClient.walletPubkey, nwcClient.secret ?? "")
        : computeSharedSecret(nwcClient.walletPubkey, nwcClient.secret ?? ""),
      // This is for Alby Go's notification service to know the encryption
      // "1.0" is nip44_v2, "0.0" is nip04
      version: isNip44 ? "1.0" : "0.0",
    };

    try {
      await storeWalletInfo(nwcClient.publicKey, walletData);
    } catch {
      errorToast(new Error("Failed to save wallet data"));
    }
  } catch (error) {
    errorToast(error, "Failed to register notifications");
  }
}

export async function deregisterWalletNotifications(
  wallet: Wallet,
  walletId: number,
) {
  if (!wallet.pushId) {
    return;
  }
  // TODO: wallets with the same secret if added will have the same token,
  // hence deregistering one might make others not work but will show
  // as ON because their push ids are not removed from the wallet store
  const response = await fetch(
    `${NOSTR_API_URL}/subscriptions/${wallet.pushId}`,
    {
      method: "DELETE",
    },
  );
  // Callers must not remove local wallet/notification data if this throws,
  // otherwise the remote subscription is orphaned with no pushId to retry.
  if (!response.ok) {
    throw new Error("Failed to deregister push notifications");
  }
  const currentWalletId = resolveWalletId(wallet, walletId);
  if (currentWalletId !== undefined) {
    useAppStore.getState().updateWallet(
      {
        pushId: "",
      },
      currentWalletId,
    );
  }
  const pubkey = getPubkeyFromNWCUrl(wallet.nostrWalletConnectUrl ?? "");
  if (pubkey) {
    await removeWalletInfo(pubkey);
  }
}

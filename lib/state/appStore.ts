import { NWCClient, type Nip47Capability } from "@getalby/sdk/nwc";
import { hexToBytes } from "@noble/hashes/utils.js";
import { getPublicKey } from "nostr-tools";
import { create } from "zustand";
import { removeAllInfo } from "~/lib/notificationsNativeStorage";
import { secureStorage } from "../secureStorage";

interface AppState {
  readonly unlocked: boolean;
  readonly nwcClient: NWCClient | undefined;
  readonly fiatCurrency: string;
  readonly selectedWalletId: number;
  readonly wallets: Wallet[];
  readonly addressBookEntries: AddressBookEntry[];
  readonly isSecurityEnabled: boolean;
  readonly isNotificationsEnabled: boolean | null;
  readonly ttsNotificationsEnabled: boolean;
  readonly isOnboarded: boolean;
  readonly expoPushToken: string;
  readonly theme?: Theme;
  readonly bitcoinDisplayFormat: BitcoinDisplayFormat;
  readonly balanceDisplayMode: BalanceDisplayMode;
  readonly lastAppStateChangeTime: number;
  setUnlocked: (unlocked: boolean) => void;
  setLastAppStateChangeTime: (lastAppStateChangeTime: number) => void;
  setTheme: (theme: Theme) => void;
  setBitcoinDisplayFormat: (bitcoinDisplayFormat: BitcoinDisplayFormat) => void;
  setBalanceDisplayMode: (balanceDisplayMode: BalanceDisplayMode) => void;
  setOnboarded: (isOnboarded: boolean) => void;
  setExpoPushToken: (expoPushToken: string) => void;
  getNWCClient: (walletId: number) => NWCClient | undefined;
  setNWCClient: (nwcClient: NWCClient | undefined) => void;
  updateWallet(wallet: Partial<Wallet>, walletId?: number): void;
  removeWallet(walletId?: number): void;
  reorderWallets(fromIndex: number, toIndex: number): void;
  setFiatCurrency(fiatCurrency: string): void;
  setSelectedWallet(appPubkey: string): void;
  setSelectedWalletId(walletId: number): void;
  setSecurityEnabled(securityEnabled: boolean): void;
  setNotificationsEnabled(notificationsEnabled: boolean | null): void;
  setTTSNotificationsEnabled(ttsNotificationsEnabled: boolean): void;
  addWallet(wallet: Wallet): void;
  addAddressBookEntry(entry: AddressBookEntry): void;
  removeAddressBookEntry: (index: number) => void;
  reset(): Promise<void>;
  getLastAlbyPayment(): Date | null;
  updateLastAlbyPayment(): void;
}

const walletKeyPrefix = "wallet";
const addressBookEntryKeyPrefix = "addressBookEntry";
const selectedWalletIdKey = "selectedWalletId";
const fiatCurrencyKey = "fiatCurrency";
const hasOnboardedKey = "hasOnboarded";
const expoPushTokenKey = "expoPushToken";
const lastAlbyPaymentKey = "lastAlbyPayment";
const themeKey = "theme";
const bitcoinDisplayFormatKey = "bitcoinDisplayFormat";
const balanceDisplayModeKey = "balanceDisplayMode";
const isSecurityEnabledKey = "isSecurityEnabled";
const isNotificationsEnabledKey = "isNotificationsEnabled";
const ttsNotificationsEnabledKey = "ttsNotificationsEnabled";

export type BitcoinDisplayFormat = "sats" | "bip177";
export type BalanceDisplayMode = "sats" | "fiat" | "hidden";
export type Theme = "light" | "dark";

export type Wallet = {
  name?: string;
  nostrWalletConnectUrl?: string;
  lightningAddress?: string;
  nwcCapabilities?: Nip47Capability[];
  pushId?: string;
};

type AddressBookEntry = {
  name?: string;
  lightningAddress: string;
};

const getWalletKey = (walletId: number) => {
  return walletKeyPrefix + walletId;
};

const getAddressBookEntryKey = (addressBookEntryId: number) => {
  return addressBookEntryKeyPrefix + addressBookEntryId;
};

function loadWallets(): Wallet[] {
  const wallets: Wallet[] = [];
  for (let i = 0; ; i++) {
    const walletJSON = secureStorage.getItem(getWalletKey(i));
    if (!walletJSON) {
      break;
    }
    wallets.push(JSON.parse(walletJSON));
  }
  return wallets;
}

function loadAddressBookEntries(): AddressBookEntry[] {
  const addressBookEntries: AddressBookEntry[] = [];
  for (let i = 0; ; i++) {
    const addressBookEntryJSON = secureStorage.getItem(
      getAddressBookEntryKey(i),
    );
    if (!addressBookEntryJSON) {
      break;
    }
    addressBookEntries.push(JSON.parse(addressBookEntryJSON));
  }
  return addressBookEntries;
}

export const useAppStore = create<AppState>()((set, get) => {
  const updateWallet = (walletUpdate: Partial<Wallet>, walletId?: number) => {
    walletId = walletId ?? get().selectedWalletId;
    const wallets = [...get().wallets];

    const wallet: Wallet = {
      ...(wallets[walletId] || {}),
      ...walletUpdate,
    };
    secureStorage.setItem(getWalletKey(walletId), JSON.stringify(wallet));
    wallets[walletId] = wallet;
    set({
      wallets,
    });
  };

  const removeWallet = (walletId?: number) => {
    const wallets = [...get().wallets];
    if (wallets.length <= 1) {
      // set to initial wallet status
      secureStorage.removeItem(hasOnboardedKey);
      secureStorage.removeItem(getWalletKey(0));
      secureStorage.setItem(selectedWalletIdKey, "0");
      set({
        isOnboarded: false,
        wallets: [],
        selectedWalletId: 0,
        nwcClient: undefined,
      });
      return;
    }
    const selectedWalletId = get().selectedWalletId;
    walletId = walletId ?? selectedWalletId;

    // move existing wallets down one
    for (let i = walletId; i < wallets.length - 1; i++) {
      const nextWallet = secureStorage.getItem(getWalletKey(i + 1));
      if (!nextWallet) {
        throw new Error("Next wallet not found");
      }
      secureStorage.setItem(getWalletKey(i), nextWallet);
    }

    secureStorage.removeItem(getWalletKey(wallets.length - 1));

    if (walletId === selectedWalletId) {
      get().setSelectedWalletId(0);
    } else if (walletId < selectedWalletId) {
      get().setSelectedWalletId(selectedWalletId - 1);
    }

    set({
      wallets: wallets.filter((_, i) => i !== walletId),
    });
  };

  const reorderWallets = (fromIndex: number, toIndex: number) => {
    const currentWallets = get().wallets;
    if (
      !Number.isInteger(fromIndex) ||
      !Number.isInteger(toIndex) ||
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= currentWallets.length ||
      toIndex >= currentWallets.length
    ) {
      return;
    }

    const wallets = [...currentWallets];
    const [movedWallet] = wallets.splice(fromIndex, 1);
    wallets.splice(toIndex, 0, movedWallet);

    const currentSelectedWalletId = get().selectedWalletId;
    let newSelectedWalletId = currentSelectedWalletId;
    if (currentSelectedWalletId === fromIndex) {
      newSelectedWalletId = toIndex;
    } else if (
      fromIndex < currentSelectedWalletId &&
      currentSelectedWalletId <= toIndex
    ) {
      newSelectedWalletId = currentSelectedWalletId - 1;
    } else if (
      toIndex <= currentSelectedWalletId &&
      currentSelectedWalletId < fromIndex
    ) {
      newSelectedWalletId = currentSelectedWalletId + 1;
    }

    const start = Math.min(fromIndex, toIndex);
    const end = Math.max(fromIndex, toIndex);
    let writtenEnd = start - 1;
    try {
      for (let i = start; i <= end; i++) {
        secureStorage.setItem(getWalletKey(i), JSON.stringify(wallets[i]));
        writtenEnd = i;
      }

      if (newSelectedWalletId !== currentSelectedWalletId) {
        secureStorage.setItem(
          selectedWalletIdKey,
          newSelectedWalletId.toString(),
        );
      }
    } catch (error) {
      for (let i = writtenEnd; i >= start; i--) {
        try {
          secureStorage.setItem(
            getWalletKey(i),
            JSON.stringify(currentWallets[i]),
          );
        } catch {
          // Best-effort rollback of remaining keys
        }
      }
      throw error;
    }

    set({
      wallets,
      selectedWalletId: newSelectedWalletId,
    });
  };

  const removeAddressBookEntry = (index: number) => {
    const addressBookEntries = [...get().addressBookEntries];
    if (index < 0 || index >= addressBookEntries.length) {
      return;
    }

    addressBookEntries.splice(index, 1);

    for (let i = index; i < addressBookEntries.length; i++) {
      secureStorage.setItem(
        getAddressBookEntryKey(i),
        JSON.stringify(addressBookEntries[i]),
      );
    }

    secureStorage.removeItem(getAddressBookEntryKey(addressBookEntries.length));

    set({ addressBookEntries });
  };

  const isSecurityEnabled =
    secureStorage.getItem(isSecurityEnabledKey) === "true";

  const theme = (secureStorage.getItem(themeKey) as Theme) || null;
  const bitcoinDisplayFormat =
    (secureStorage.getItem(bitcoinDisplayFormatKey) as BitcoinDisplayFormat) ||
    "bip177";
  const balanceDisplayMode =
    (secureStorage.getItem(balanceDisplayModeKey) as BalanceDisplayMode) ||
    "sats";

  const initialWallets = loadWallets();

  const selectedWalletId = Number(secureStorage.getItem(selectedWalletIdKey));
  const initialSelectedWalletId =
    typeof initialWallets[selectedWalletId] !== "undefined"
      ? selectedWalletId
      : 0;

  return {
    unlocked: !isSecurityEnabled,
    addressBookEntries: loadAddressBookEntries(),
    wallets: initialWallets,
    nwcClient: getNWCClient(initialSelectedWalletId),
    fiatCurrency: secureStorage.getItem(fiatCurrencyKey) ?? "USD",
    isSecurityEnabled,
    isNotificationsEnabled: secureStorage.getItem(isNotificationsEnabledKey)
      ? secureStorage.getItem(isNotificationsEnabledKey) === "true"
      : null,
    ttsNotificationsEnabled:
      secureStorage.getItem(ttsNotificationsEnabledKey) === "true",
    theme,
    bitcoinDisplayFormat,
    balanceDisplayMode,
    isOnboarded: secureStorage.getItem(hasOnboardedKey) === "true",
    selectedWalletId: initialSelectedWalletId,
    expoPushToken: secureStorage.getItem(expoPushTokenKey) || "",
    lastAppStateChangeTime: 0,
    updateWallet,
    removeWallet,
    reorderWallets,
    removeAddressBookEntry,
    getNWCClient,
    setUnlocked: (unlocked) => {
      set({ unlocked });
    },
    setTheme: (theme) => {
      secureStorage.setItem(themeKey, theme);
      set({ theme });
    },
    setBalanceDisplayMode: (balanceDisplayMode) => {
      secureStorage.setItem(balanceDisplayModeKey, balanceDisplayMode);
      set({ balanceDisplayMode });
    },
    setBitcoinDisplayFormat: (bitcoinDisplayFormat) => {
      secureStorage.setItem(bitcoinDisplayFormatKey, bitcoinDisplayFormat);
      set({ bitcoinDisplayFormat });
    },
    setOnboarded: (isOnboarded) => {
      if (isOnboarded) {
        secureStorage.setItem(hasOnboardedKey, "true");
      } else {
        secureStorage.removeItem(hasOnboardedKey);
      }
      set({ isOnboarded });
    },
    setExpoPushToken: (expoPushToken) => {
      secureStorage.setItem(expoPushTokenKey, expoPushToken);
      set({ expoPushToken });
    },
    setNWCClient: (nwcClient) => set({ nwcClient }),
    setSecurityEnabled: (isEnabled) => {
      secureStorage.setItem(isSecurityEnabledKey, isEnabled.toString());
      set({
        isSecurityEnabled: isEnabled,
        ...(!isEnabled ? { unlocked: true } : {}),
      });
    },
    setNotificationsEnabled: (isEnabled) => {
      if (isEnabled === null) {
        secureStorage.removeItem(isNotificationsEnabledKey);
      } else {
        secureStorage.setItem(isNotificationsEnabledKey, isEnabled.toString());
      }
      set({
        isNotificationsEnabled: isEnabled,
      });
    },
    setTTSNotificationsEnabled: (ttsNotificationsEnabled) => {
      secureStorage.setItem(
        ttsNotificationsEnabledKey,
        ttsNotificationsEnabled.toString(),
      );
      set({
        ttsNotificationsEnabled: ttsNotificationsEnabled,
      });
    },
    setFiatCurrency: (fiatCurrency) => {
      const displayMode = get().balanceDisplayMode;
      secureStorage.setItem(fiatCurrencyKey, fiatCurrency);
      set({
        fiatCurrency,
        balanceDisplayMode:
          !fiatCurrency && displayMode === "fiat" ? "sats" : displayMode,
      });
    },
    setSelectedWallet: (appPubkey) => {
      const wallets = get().wallets;
      for (let i = 0; i < wallets.length; i++) {
        const wallet = wallets[i];
        // unfortunately we can only get the wallet pubkey from the connection secret
        if (wallet.nostrWalletConnectUrl) {
          const parsedUrl = NWCClient.parseWalletConnectUrl(
            wallet.nostrWalletConnectUrl,
          );
          if (parsedUrl.secret) {
            const walletAppPubkey = getPublicKey(hexToBytes(parsedUrl.secret));
            if (walletAppPubkey === appPubkey) {
              get().setSelectedWalletId(i);
              break;
            }
          }
        }
      }
    },
    setSelectedWalletId: (selectedWalletId) => {
      if (typeof get().wallets[selectedWalletId] !== "undefined") {
        set({
          selectedWalletId,
          nwcClient: getNWCClient(selectedWalletId),
        });
        secureStorage.setItem(selectedWalletIdKey, selectedWalletId.toString());
      }
    },
    addWallet: (wallet: Wallet) => {
      const currentWallets = get().wallets;
      const newWalletId = currentWallets.length;
      secureStorage.setItem(getWalletKey(newWalletId), JSON.stringify(wallet));
      set({
        wallets: [...currentWallets, wallet],
        selectedWalletId: newWalletId,
      });
    },
    addAddressBookEntry: (addressBookEntry: AddressBookEntry) => {
      const currentAddressBookEntries = get().addressBookEntries;
      const newAddressBookEntryId = currentAddressBookEntries.length;
      secureStorage.setItem(
        getAddressBookEntryKey(newAddressBookEntryId),
        JSON.stringify(addressBookEntry),
      );
      set({
        addressBookEntries: [...currentAddressBookEntries, addressBookEntry],
      });
    },
    getLastAlbyPayment: () => {
      const result = secureStorage.getItem(lastAlbyPaymentKey);
      if (result) {
        return new Date(result);
      }
      return null;
    },
    updateLastAlbyPayment: () => {
      secureStorage.setItem(lastAlbyPaymentKey, new Date().toString());
    },
    setLastAppStateChangeTime: (lastAppStateChangeTime) =>
      set({
        lastAppStateChangeTime,
      }),
    async reset() {
      await removeAllInfo();

      // clear wallets
      for (let i = 0; i < get().wallets.length; i++) {
        secureStorage.removeItem(getWalletKey(i));
      }
      // clear address book
      for (let i = 0; i < get().addressBookEntries.length; i++) {
        secureStorage.removeItem(getAddressBookEntryKey(i));
      }

      // clear fiat currency
      secureStorage.removeItem(fiatCurrencyKey);

      // clear security enabled status
      secureStorage.removeItem(isSecurityEnabledKey);

      // clear onboarding status
      secureStorage.removeItem(hasOnboardedKey);

      // clear last alby payment date
      secureStorage.removeItem(lastAlbyPaymentKey);

      // set to initial wallet status
      secureStorage.setItem(selectedWalletIdKey, "0");

      // clear notifications enabled status
      secureStorage.removeItem(isNotificationsEnabledKey);

      // clear expo push notifications token
      secureStorage.removeItem(expoPushTokenKey);

      set({
        nwcClient: undefined,
        fiatCurrency: undefined,
        selectedWalletId: 0,
        wallets: [],
        addressBookEntries: [],
        isSecurityEnabled: false,
        isOnboarded: false,
      });
    },
  };
});

function getNWCClient(walletId: number): NWCClient | undefined {
  const walletJSON = secureStorage.getItem(getWalletKey(walletId));
  if (!walletJSON) {
    return undefined;
  }
  const wallet: Wallet = JSON.parse(walletJSON);
  if (!wallet.nostrWalletConnectUrl) {
    return undefined;
  }

  return new NWCClient({
    nostrWalletConnectUrl: wallet.nostrWalletConnectUrl,
  });
}

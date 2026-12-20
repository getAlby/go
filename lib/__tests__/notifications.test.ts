import type { NWCClient } from "@getalby/sdk/nwc";
import { getWalletCacheKey } from "../createNwcFetcher";
import {
  deregisterWalletNotifications,
  registerWalletNotifications,
} from "../notifications";
import * as secureStorageModule from "../secureStorage";
import { useAppStore, type Wallet } from "../state/appStore";

jest.mock("../errorToast", () => ({
  errorToast: jest.fn(),
}));

jest.mock("../notificationsNativeStorage", () => ({
  removeAllInfo: jest.fn(async () => {}),
  removeWalletInfo: jest.fn(async () => {}),
  storeWalletInfo: jest.fn(async () => {}),
}));

jest.mock("../utils", () => ({
  computeSharedSecret: jest.fn(() => "shared-secret"),
  getConversationKey: jest.fn(() => "conversation-key"),
  getPubkeyFromNWCUrl: jest.fn(() => "wallet-pubkey"),
}));

jest.mock("../secureStorage", () => {
  const store = new Map<string, string>();
  return {
    __store: store,
    secureStorage: {
      getItem: jest.fn((key: string) => store.get(key) ?? null),
      setItem: jest.fn((key: string, value: string) => {
        store.set(key, value);
      }),
      removeItem: jest.fn((key: string) => {
        store.delete(key);
      }),
    },
  };
});

jest.mock("@getalby/sdk/nwc", () => ({
  NWCClient: jest.fn().mockImplementation((opts) => ({
    nostrWalletConnectUrl: opts.nostrWalletConnectUrl,
    relayUrls: ["wss://relay.example.com"],
    publicKey: `pub-${opts.nostrWalletConnectUrl}`,
    walletPubkey: `wallet-${opts.nostrWalletConnectUrl}`,
    secret: "01".repeat(32),
    getWalletServiceInfo: jest.fn(async () => ({
      encryptions: ["nip44_v2"],
    })),
  })),
}));

jest.mock("@noble/hashes/utils.js", () => ({
  hexToBytes: jest.fn(),
}));

jest.mock("nostr-tools", () => ({
  getPublicKey: jest.fn(),
}));

const mockStorageMap = (
  secureStorageModule as unknown as { __store: Map<string, string> }
).__store;

function seedWallets(wallets: Wallet[], selectedWalletId = 0) {
  mockStorageMap.clear();
  wallets.forEach((wallet, index) => {
    mockStorageMap.set(`wallet${index}`, JSON.stringify(wallet));
  });
  mockStorageMap.set("selectedWalletId", selectedWalletId.toString());
  useAppStore.setState({
    wallets,
    selectedWalletId,
    expoPushToken: "ExponentPushToken[test]",
  });
}

describe("notifications wallet identity preservation", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.clearAllMocks();
    mockStorageMap.clear();
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  it("writes pushId to the moved wallet when reordered during registration", async () => {
    const walletA: Wallet = {
      name: "Wallet A",
      nostrWalletConnectUrl: "nostr+walletconnect://a",
      nwcCapabilities: ["notifications"],
    };
    const walletB: Wallet = {
      name: "Wallet B",
      nostrWalletConnectUrl: "nostr+walletconnect://b",
      nwcCapabilities: ["notifications"],
    };
    seedWallets([walletA, walletB]);

    global.fetch = jest.fn(async () => {
      // Simulate user reordering Wallet A from index 0 to index 1 while POST is in flight
      useAppStore.getState().reorderWallets(0, 1);
      return {
        ok: true,
        json: async () => ({ subscriptionId: "sub-wallet-a" }),
      } as Response;
    });

    await registerWalletNotifications(walletA, 0);

    const { wallets } = useAppStore.getState();
    expect(wallets[0].name).toBe("Wallet B");
    expect(wallets[0].pushId).toBeUndefined();
    expect(wallets[1].name).toBe("Wallet A");
    expect(wallets[1].pushId).toBe("sub-wallet-a");
    expect(JSON.parse(mockStorageMap.get("wallet0")!).pushId).toBeUndefined();
    expect(JSON.parse(mockStorageMap.get("wallet1")!).pushId).toBe(
      "sub-wallet-a",
    );
  });

  it("clears pushId on the moved wallet when reordered during deregistration", async () => {
    const walletA: Wallet = {
      name: "Wallet A",
      nostrWalletConnectUrl: "nostr+walletconnect://a",
      pushId: "sub-wallet-a",
    };
    const walletB: Wallet = {
      name: "Wallet B",
      nostrWalletConnectUrl: "nostr+walletconnect://b",
      pushId: "sub-wallet-b",
    };
    seedWallets([walletA, walletB]);

    global.fetch = jest.fn(async () => {
      // Simulate user reordering Wallet A from index 0 to index 1 while DELETE is in flight
      useAppStore.getState().reorderWallets(0, 1);
      return { ok: true } as Response;
    });

    await deregisterWalletNotifications(walletA, 0);

    const { wallets } = useAppStore.getState();
    expect(wallets[0].name).toBe("Wallet B");
    expect(wallets[0].pushId).toBe("sub-wallet-b");
    expect(wallets[1].name).toBe("Wallet A");
    expect(wallets[1].pushId).toBe("");
  });
});

describe("getWalletCacheKey", () => {
  it("stays stable across wallet index changes for the same NWCClient", () => {
    const client = {
      walletPubkey: "hub-pubkey",
      publicKey: "conn-pubkey",
      secret: "01".repeat(32),
    } as unknown as NWCClient;

    expect(getWalletCacheKey(client, 0)).toBe("hub-pubkey:conn-pubkey");
    expect(getWalletCacheKey(client, 3)).toBe("hub-pubkey:conn-pubkey");
    expect(getWalletCacheKey(undefined, 0)).toBeUndefined();
  });
});

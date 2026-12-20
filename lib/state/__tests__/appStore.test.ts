import type { NWCClient } from "@getalby/sdk/nwc";
import * as secureStorageModule from "../../secureStorage";
import { useAppStore, type Wallet } from "../appStore";

jest.mock("../../secureStorage", () => {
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

jest.mock("../../notificationsNativeStorage", () => ({
  removeAllInfo: jest.fn(async () => {}),
}));

jest.mock("@getalby/sdk/nwc", () => ({
  NWCClient: jest.fn().mockImplementation((opts) => ({
    nostrWalletConnectUrl: opts.nostrWalletConnectUrl,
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

function seedWallets(wallets: Wallet[], selectedWalletId: number) {
  mockStorageMap.clear();
  wallets.forEach((wallet, index) => {
    mockStorageMap.set(`wallet${index}`, JSON.stringify(wallet));
  });
  mockStorageMap.set("selectedWalletId", selectedWalletId.toString());

  const mockNwcClient = {
    nostrWalletConnectUrl: wallets[selectedWalletId]?.nostrWalletConnectUrl,
  } as unknown as NWCClient;

  useAppStore.setState({
    wallets,
    selectedWalletId,
    nwcClient: mockNwcClient,
  });

  return mockNwcClient;
}

const sampleWallets: Wallet[] = [
  { name: "Wallet A", nostrWalletConnectUrl: "nostr+walletconnect://a" },
  { name: "Wallet B", nostrWalletConnectUrl: "nostr+walletconnect://b" },
  { name: "Wallet C", nostrWalletConnectUrl: "nostr+walletconnect://c" },
  { name: "Wallet D", nostrWalletConnectUrl: "nostr+walletconnect://d" },
  { name: "Wallet E", nostrWalletConnectUrl: "nostr+walletconnect://e" },
];

describe("appStore.reorderWallets", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockStorageMap.clear();
  });

  it("moves the selected wallet down and keeps it selected without recreating nwcClient", () => {
    const client = seedWallets(sampleWallets, 0);

    useAppStore.getState().reorderWallets(0, 3);

    const state = useAppStore.getState();
    expect(state.wallets.map((w) => w.name)).toEqual([
      "Wallet B",
      "Wallet C",
      "Wallet D",
      "Wallet A",
      "Wallet E",
    ]);
    expect(state.selectedWalletId).toBe(3);
    expect(state.nwcClient).toBe(client);
    expect(mockStorageMap.get("selectedWalletId")).toBe("3");
    expect(JSON.parse(mockStorageMap.get("wallet0")!).name).toBe("Wallet B");
    expect(JSON.parse(mockStorageMap.get("wallet3")!).name).toBe("Wallet A");
    expect(JSON.parse(mockStorageMap.get("wallet4")!).name).toBe("Wallet E");
  });

  it("moves the selected wallet up and keeps it selected", () => {
    seedWallets(sampleWallets, 3);

    useAppStore.getState().reorderWallets(3, 1);

    const state = useAppStore.getState();
    expect(state.wallets.map((w) => w.name)).toEqual([
      "Wallet A",
      "Wallet D",
      "Wallet B",
      "Wallet C",
      "Wallet E",
    ]);
    expect(state.selectedWalletId).toBe(1);
    expect(mockStorageMap.get("selectedWalletId")).toBe("1");
    expect(JSON.parse(mockStorageMap.get("wallet1")!).name).toBe("Wallet D");
    expect(JSON.parse(mockStorageMap.get("wallet2")!).name).toBe("Wallet B");
    expect(JSON.parse(mockStorageMap.get("wallet3")!).name).toBe("Wallet C");
  });

  it("decrements selectedWalletId when dragging a wallet from above to below the selected wallet", () => {
    seedWallets(sampleWallets, 2);

    useAppStore.getState().reorderWallets(0, 3);

    const state = useAppStore.getState();
    expect(state.wallets[state.selectedWalletId].name).toBe("Wallet C");
    expect(state.selectedWalletId).toBe(1);
    expect(mockStorageMap.get("selectedWalletId")).toBe("1");
  });

  it("decrements selectedWalletId when dragging a wallet from above onto the selected wallet index", () => {
    seedWallets(sampleWallets, 2);

    useAppStore.getState().reorderWallets(0, 2);

    const state = useAppStore.getState();
    expect(state.wallets[state.selectedWalletId].name).toBe("Wallet C");
    expect(state.selectedWalletId).toBe(1);
    expect(mockStorageMap.get("selectedWalletId")).toBe("1");
  });

  it("increments selectedWalletId when dragging a wallet from below to above the selected wallet", () => {
    seedWallets(sampleWallets, 2);

    useAppStore.getState().reorderWallets(4, 1);

    const state = useAppStore.getState();
    expect(state.wallets[state.selectedWalletId].name).toBe("Wallet C");
    expect(state.selectedWalletId).toBe(3);
    expect(mockStorageMap.get("selectedWalletId")).toBe("3");
  });

  it("increments selectedWalletId when dragging a wallet from below onto the selected wallet index", () => {
    seedWallets(sampleWallets, 2);

    useAppStore.getState().reorderWallets(4, 2);

    const state = useAppStore.getState();
    expect(state.wallets[state.selectedWalletId].name).toBe("Wallet C");
    expect(state.selectedWalletId).toBe(3);
    expect(mockStorageMap.get("selectedWalletId")).toBe("3");
  });

  it("leaves selectedWalletId unchanged when reordering wallets without crossing it", () => {
    seedWallets(sampleWallets, 2);

    useAppStore.getState().reorderWallets(0, 1);

    expect(useAppStore.getState().selectedWalletId).toBe(2);
    expect(useAppStore.getState().wallets[2].name).toBe("Wallet C");

    useAppStore.getState().reorderWallets(3, 4);

    expect(useAppStore.getState().selectedWalletId).toBe(2);
    expect(useAppStore.getState().wallets.map((w) => w.name)).toEqual([
      "Wallet B",
      "Wallet A",
      "Wallet C",
      "Wallet E",
      "Wallet D",
    ]);
  });

  it("ignores invalid or no-op reorder indices", () => {
    seedWallets(sampleWallets, 1);
    const snapshot = new Map(mockStorageMap);

    useAppStore.getState().reorderWallets(1, 1);
    useAppStore.getState().reorderWallets(-1, 2);
    useAppStore.getState().reorderWallets(0, 5);
    useAppStore.getState().reorderWallets(1.5, 2);

    expect(useAppStore.getState().wallets).toEqual(sampleWallets);
    expect(useAppStore.getState().selectedWalletId).toBe(1);
    expect(mockStorageMap).toEqual(snapshot);
  });

  it("rolls back written wallet entries and preserves state when a SecureStore wallet write fails mid-reorder", () => {
    seedWallets(sampleWallets, 0);
    const snapshot = new Map(mockStorageMap);
    const setItemMock = secureStorageModule.secureStorage.setItem as jest.Mock;
    const originalImpl = setItemMock.getMockImplementation();

    setItemMock.mockImplementation((key: string, value: string) => {
      if (key === "wallet2" && JSON.parse(value).name === "Wallet D") {
        throw new Error("Keychain write failed");
      }
      mockStorageMap.set(key, value);
    });

    try {
      expect(() => useAppStore.getState().reorderWallets(0, 3)).toThrow(
        "Keychain write failed",
      );
    } finally {
      setItemMock.mockImplementation(originalImpl);
    }

    expect(useAppStore.getState().wallets).toEqual(sampleWallets);
    expect(useAppStore.getState().selectedWalletId).toBe(0);
    expect(mockStorageMap).toEqual(snapshot);
  });

  it("rolls back written wallet entries when persisting selectedWalletId fails", () => {
    seedWallets(sampleWallets, 0);
    const snapshot = new Map(mockStorageMap);
    const setItemMock = secureStorageModule.secureStorage.setItem as jest.Mock;
    const originalImpl = setItemMock.getMockImplementation();

    setItemMock.mockImplementation((key: string, value: string) => {
      if (key === "selectedWalletId") {
        throw new Error("selectedWalletId write failed");
      }
      mockStorageMap.set(key, value);
    });

    try {
      expect(() => useAppStore.getState().reorderWallets(0, 2)).toThrow(
        "selectedWalletId write failed",
      );
    } finally {
      setItemMock.mockImplementation(originalImpl);
    }

    expect(useAppStore.getState().wallets).toEqual(sampleWallets);
    expect(useAppStore.getState().selectedWalletId).toBe(0);
    expect(mockStorageMap).toEqual(snapshot);
  });
});

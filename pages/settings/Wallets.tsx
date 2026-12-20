import * as Haptics from "expo-haptics";
import { Link, router } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  type AccessibilityActionEvent,
  type LayoutChangeEvent,
  Platform,
  TouchableOpacity,
  View,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  scrollTo,
  type SharedValue,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useFrameCallback,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Toast from "react-native-toast-message";
import { scheduleOnRN } from "react-native-worklets";
import DragHandleIcon from "~/components/icons/DragHandleIcon";
import NWCIcon from "~/components/icons/NWCIcon";
import SlidersIcon from "~/components/icons/SlidersIcon";
import Screen from "~/components/Screen";
import { Button } from "~/components/ui/button";
import { Text } from "~/components/ui/text";
import { DEFAULT_WALLET_NAME } from "~/lib/constants";
import { errorToast } from "~/lib/errorToast";
import { useAppStore, type Wallet } from "~/lib/state/appStore";
import { useThemeColor } from "~/lib/useThemeColor";
import { cn } from "~/lib/utils";

const IS_IOS = Platform.OS === "ios";
const LIST_TOP_PADDING = 16;
const DEFAULT_ROW_HEIGHT = 70;
const SHIFT_DURATION_MS = 180;
const SETTLE_DURATION_MS = 180;
const AUTO_SCROLL_EDGE_THRESHOLD = 64;
const AUTO_SCROLL_MAX_SPEED = 420;

type NativeScrollGesture = ReturnType<typeof Gesture.Native>;

interface SortableWalletRowProps {
  wallet: Wallet;
  index: number;
  walletCount: number;
  active: boolean;
  canReorder: boolean;
  isDragging: boolean;
  activeIndex: SharedValue<number>;
  targetIndex: SharedValue<number>;
  dragOffsetY: SharedValue<number>;
  dragScale: SharedValue<number>;
  isSettling: SharedValue<boolean>;
  itemHeight: SharedValue<number>;
  itemCount: SharedValue<number>;
  scrollOffsetY: SharedValue<number>;
  dragStartScrollY: SharedValue<number>;
  lastTranslationY: SharedValue<number>;
  nativeScrollGesture: NativeScrollGesture;
  mutedColor: string;
  shadowColor: string;
  onDragStart: () => void;
  onDragSwap: () => void;
  onDragCommit: (from: number, to: number) => void;
  onDragCancel: () => void;
  onSelectWallet: (index: number, walletName: string) => void;
  onMeasureRowHeight?: (event: LayoutChangeEvent) => void;
}

function SortableWalletRow({
  wallet,
  index,
  walletCount,
  active,
  canReorder,
  isDragging,
  activeIndex,
  targetIndex,
  dragOffsetY,
  dragScale,
  isSettling,
  itemHeight,
  itemCount,
  scrollOffsetY,
  dragStartScrollY,
  lastTranslationY,
  nativeScrollGesture,
  mutedColor,
  shadowColor,
  onDragStart,
  onDragSwap,
  onDragCommit,
  onDragCancel,
  onSelectWallet,
  onMeasureRowHeight,
}: SortableWalletRowProps) {
  const walletName = wallet.name || DEFAULT_WALLET_NAME;

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(canReorder)
        .minDistance(2)
        .hitSlop({ left: 8, right: 4 })
        .shouldCancelWhenOutside(false)
        .blocksExternalGesture(nativeScrollGesture)
        .onStart((event) => {
          if (isSettling.get() || activeIndex.get() !== -1) {
            return;
          }
          activeIndex.set(index);
          targetIndex.set(index);
          dragStartScrollY.set(scrollOffsetY.get());
          lastTranslationY.set(event.translationY);

          const count = itemCount.get();
          const h = itemHeight.get();
          const minOffset = -index * h;
          const maxOffset = (count - 1 - index) * h;
          dragOffsetY.set(
            Math.max(minOffset, Math.min(maxOffset, event.translationY)),
          );
          dragScale.set(withTiming(1.02, { duration: 150 }));
          scheduleOnRN(onDragStart);
        })
        .onUpdate((event) => {
          if (activeIndex.get() !== index || isSettling.get()) {
            return;
          }
          const count = itemCount.get();
          const h = itemHeight.get();
          if (count <= 1 || h <= 0) {
            return;
          }

          lastTranslationY.set(event.translationY);
          const scrollDelta = scrollOffsetY.get() - dragStartScrollY.get();
          const rawOffset = event.translationY + scrollDelta;
          const minOffset = -index * h;
          const maxOffset = (count - 1 - index) * h;
          const clampedOffset = Math.max(
            minOffset,
            Math.min(maxOffset, rawOffset),
          );
          dragOffsetY.set(clampedOffset);

          const nextTarget = Math.max(
            0,
            Math.min(count - 1, Math.round(index + clampedOffset / h)),
          );
          if (nextTarget !== targetIndex.get()) {
            targetIndex.set(nextTarget);
            scheduleOnRN(onDragSwap);
          }
        })
        .onFinalize((_event, success) => {
          if (activeIndex.get() !== index || isSettling.get()) {
            return;
          }
          isSettling.set(true);
          const from = activeIndex.get();
          const to = targetIndex.get();
          const shouldCommit = success && from !== to;
          if (!shouldCommit) {
            targetIndex.set(from);
          }
          const destinationOffset = shouldCommit
            ? (to - from) * itemHeight.get()
            : 0;

          dragScale.set(withTiming(1, { duration: SETTLE_DURATION_MS }));
          dragOffsetY.set(
            withTiming(
              destinationOffset,
              { duration: SETTLE_DURATION_MS },
              () => {
                if (shouldCommit) {
                  scheduleOnRN(onDragCommit, from, to);
                } else {
                  activeIndex.set(-1);
                  targetIndex.set(-1);
                  dragOffsetY.set(0);
                  dragScale.set(1);
                  isSettling.set(false);
                  scheduleOnRN(onDragCancel);
                }
              },
            ),
          );
        }),
    [
      activeIndex,
      canReorder,
      dragOffsetY,
      dragScale,
      dragStartScrollY,
      index,
      isSettling,
      itemCount,
      itemHeight,
      lastTranslationY,
      nativeScrollGesture,
      onDragCancel,
      onDragCommit,
      onDragStart,
      onDragSwap,
      scrollOffsetY,
      targetIndex,
    ],
  );

  const animatedContainerStyle = useAnimatedStyle(() => {
    const from = activeIndex.get();
    const to = targetIndex.get();

    if (from === -1) {
      return {
        transform: [{ translateY: 0 }, { scale: 1 }],
        zIndex: 0,
      };
    }

    if (from === index) {
      return {
        transform: [
          { translateY: dragOffsetY.get() },
          { scale: dragScale.get() },
        ],
        zIndex: 100,
      };
    }

    const h = itemHeight.get();
    let shift = 0;
    if (from < to && index > from && index <= to) {
      shift = -h;
    } else if (to < from && index >= to && index < from) {
      shift = h;
    }

    return {
      transform: [
        { translateY: withTiming(shift, { duration: SHIFT_DURATION_MS }) },
        { scale: 1 },
      ],
      zIndex: 0,
    };
  }, [index]);

  const animatedCardStyle = useAnimatedStyle(() => {
    const isActive = activeIndex.get() === index;
    if (IS_IOS) {
      return {
        backgroundColor: isActive ? mutedColor : "transparent",
        shadowColor,
        shadowOpacity: isActive ? 0.25 : 0,
        shadowOffset: { width: 0, height: isActive ? 4 : 0 },
        shadowRadius: isActive ? 8 : 0,
      };
    }

    return {
      backgroundColor: isActive ? mutedColor : "transparent",
      elevation: isActive ? 8 : 0,
      shadowColor,
    };
  }, [index, mutedColor, shadowColor]);

  return (
    <Animated.View
      className="pb-2"
      style={animatedContainerStyle}
      onLayout={onMeasureRowHeight}
    >
      <Animated.View
        className={cn(
          "flex flex-row items-center rounded-2xl border-[3px]",
          active ? "border-primary" : "border-transparent",
        )}
        style={animatedCardStyle}
      >
        {canReorder && (
          <GestureDetector gesture={panGesture}>
            <Animated.View
              className="pl-4 pr-3 py-4 justify-center items-center"
              accessible
              accessibilityRole="adjustable"
              accessibilityLabel={`Reorder ${walletName}`}
              accessibilityHint="Use Move up or Move down actions, or drag to change wallet order"
              accessibilityActions={[
                { name: "increment", label: "Move up" },
                { name: "decrement", label: "Move down" },
              ]}
              onAccessibilityAction={(event: AccessibilityActionEvent) => {
                if (
                  isDragging ||
                  isSettling.get() ||
                  activeIndex.get() !== -1
                ) {
                  return;
                }
                if (event.nativeEvent.actionName === "increment" && index > 0) {
                  onDragCommit(index, index - 1);
                } else if (
                  event.nativeEvent.actionName === "decrement" &&
                  index < walletCount - 1
                ) {
                  onDragCommit(index, index + 1);
                }
              }}
            >
              <DragHandleIcon width={20} height={20} />
            </Animated.View>
          </GestureDetector>
        )}
        <TouchableOpacity
          disabled={isDragging}
          onPress={() => onSelectWallet(index, walletName)}
          className={cn(
            "flex-1 flex-row items-center py-4",
            canReorder ? "pl-1" : "pl-6",
          )}
        >
          <Text
            className={cn(
              Platform.select({
                ios: "ios:text-lg ios:sm:text-xl",
                android: "android:text-lg",
              }),
              "flex-1",
              active ? "font-semibold2" : "font-medium2",
            )}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {walletName}
          </Text>
        </TouchableOpacity>
        <Link href={`/settings/wallets/${index}`} asChild>
          <TouchableOpacity
            disabled={isDragging}
            className="pl-3 pr-5 py-4"
            accessibilityLabel={`Edit ${walletName}`}
          >
            <SlidersIcon solid width={22} height={22} />
          </TouchableOpacity>
        </Link>
      </Animated.View>
    </Animated.View>
  );
}

export function Wallets() {
  const selectedWalletId = useAppStore((store) => store.selectedWalletId);
  const wallets = useAppStore((store) => store.wallets);
  const { muted, shadow } = useThemeColor("muted", "shadow");

  const [isDragging, setIsDragging] = useState(false);
  const pendingResetRef = useRef(false);

  const scrollViewRef = useAnimatedRef<Animated.ScrollView>();
  const activeIndex = useSharedValue(-1);
  const targetIndex = useSharedValue(-1);
  const dragOffsetY = useSharedValue(0);
  const dragScale = useSharedValue(1);
  const isSettling = useSharedValue(false);
  const itemHeight = useSharedValue(DEFAULT_ROW_HEIGHT);
  const itemCount = useSharedValue(wallets.length);
  const scrollOffsetY = useSharedValue(0);
  const dragStartScrollY = useSharedValue(0);
  const lastTranslationY = useSharedValue(0);
  const scrollViewHeight = useSharedValue(0);
  const contentHeight = useSharedValue(0);

  const nativeScrollGesture = useMemo(
    () => Gesture.Native().shouldCancelWhenOutside(false),
    [],
  );

  useEffect(() => {
    itemCount.set(wallets.length);
  }, [wallets.length, itemCount]);

  useLayoutEffect(() => {
    if (pendingResetRef.current) {
      pendingResetRef.current = false;
      activeIndex.set(-1);
      targetIndex.set(-1);
      dragOffsetY.set(0);
      dragScale.set(1);
      isSettling.set(false);
    }
  }, [wallets, activeIndex, targetIndex, dragOffsetY, dragScale, isSettling]);

  const handleDragSwap = useCallback(() => {
    Haptics.selectionAsync().catch(() => {});
  }, []);

  const autoScrollCallback = useFrameCallback((frameInfo) => {
    const from = activeIndex.get();
    if (from < 0 || isSettling.get()) {
      return;
    }

    const maxScrollY = contentHeight.get() - scrollViewHeight.get();
    if (maxScrollY <= 0 || scrollViewHeight.get() <= 0) {
      return;
    }

    const h = itemHeight.get();
    const currentScrollY = scrollOffsetY.get();
    const draggedTopInViewport =
      LIST_TOP_PADDING + from * h + dragOffsetY.get() - currentScrollY;
    const draggedBottomInViewport = draggedTopInViewport + h;

    let direction = 0;
    let intensity = 0;

    if (
      draggedTopInViewport < AUTO_SCROLL_EDGE_THRESHOLD &&
      currentScrollY > 0
    ) {
      direction = -1;
      intensity = Math.min(
        1,
        (AUTO_SCROLL_EDGE_THRESHOLD - draggedTopInViewport) /
          AUTO_SCROLL_EDGE_THRESHOLD,
      );
    } else if (
      draggedBottomInViewport >
        scrollViewHeight.get() - AUTO_SCROLL_EDGE_THRESHOLD &&
      currentScrollY < maxScrollY
    ) {
      direction = 1;
      intensity = Math.min(
        1,
        (draggedBottomInViewport -
          (scrollViewHeight.get() - AUTO_SCROLL_EDGE_THRESHOLD)) /
          AUTO_SCROLL_EDGE_THRESHOLD,
      );
    }

    if (direction === 0) {
      return;
    }

    const dt = Math.min(frameInfo.timeSincePreviousFrame ?? 16, 50) / 1000;
    const delta =
      direction * AUTO_SCROLL_MAX_SPEED * Math.max(0.2, intensity) * dt;
    const nextScrollY = Math.max(
      0,
      Math.min(maxScrollY, currentScrollY + delta),
    );

    if (nextScrollY !== currentScrollY) {
      scrollOffsetY.set(nextScrollY);
      scrollTo(scrollViewRef, 0, nextScrollY, false);

      const count = itemCount.get();
      const scrollDelta = nextScrollY - dragStartScrollY.get();
      const rawOffset = lastTranslationY.get() + scrollDelta;
      const minOffset = -from * h;
      const maxOffset = (count - 1 - from) * h;
      const clampedOffset = Math.max(minOffset, Math.min(maxOffset, rawOffset));
      dragOffsetY.set(clampedOffset);

      const nextTarget = Math.max(
        0,
        Math.min(count - 1, Math.round(from + clampedOffset / h)),
      );
      if (nextTarget !== targetIndex.get()) {
        targetIndex.set(nextTarget);
        scheduleOnRN(handleDragSwap);
      }
    }
  }, false);

  const handleDragStart = useCallback(() => {
    setIsDragging(true);
    autoScrollCallback.setActive(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  }, [autoScrollCallback]);

  const handleDragCancel = useCallback(() => {
    autoScrollCallback.setActive(false);
    setIsDragging(false);
  }, [autoScrollCallback]);

  const resetDragState = useCallback(() => {
    pendingResetRef.current = false;
    activeIndex.set(-1);
    targetIndex.set(-1);
    dragOffsetY.set(0);
    dragScale.set(1);
    isSettling.set(false);
  }, [activeIndex, targetIndex, dragOffsetY, dragScale, isSettling]);

  const handleDragCommit = useCallback(
    (from: number, to: number) => {
      autoScrollCallback.setActive(false);
      setIsDragging(false);

      const currentWallets = useAppStore.getState().wallets;
      const canMove =
        from !== to &&
        from >= 0 &&
        to >= 0 &&
        from < currentWallets.length &&
        to < currentWallets.length;

      if (!canMove) {
        resetDragState();
        return;
      }

      pendingResetRef.current = true;
      try {
        useAppStore.getState().reorderWallets(from, to);
      } catch (error) {
        resetDragState();
        errorToast(error, "Failed to reorder wallets");
      }
    },
    [autoScrollCallback, resetDragState],
  );

  const handleSelectWallet = useCallback(
    (index: number, walletName: string) => {
      if (index !== selectedWalletId) {
        useAppStore.getState().setSelectedWalletId(index);
        router.dismissAll();
        router.navigate("/");
        Toast.show({
          type: "success",
          text1: `Switched wallet`,
          text2: `Current wallet set to ${walletName}`,
          position: "top",
        });
      }
    },
    [selectedWalletId],
  );

  const handleMeasureRowHeight = useCallback(
    (event: LayoutChangeEvent) => {
      const measuredHeight = event.nativeEvent.layout.height;
      if (measuredHeight > 0) {
        itemHeight.set(measuredHeight);
      }
    },
    [itemHeight],
  );

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollOffsetY.set(event.contentOffset.y);
    },
  });

  const canReorder = wallets.length > 1;

  return (
    <>
      <Screen title="Manage Wallets" />
      <View className="flex-1">
        <GestureDetector gesture={nativeScrollGesture}>
          <Animated.ScrollView
            ref={scrollViewRef}
            className="flex-1"
            contentContainerStyle={{
              flexGrow: 1,
              paddingTop: LIST_TOP_PADDING,
              paddingHorizontal: 24,
              paddingBottom: 16,
            }}
            scrollEnabled={!isDragging}
            scrollEventThrottle={16}
            onScroll={scrollHandler}
            onLayout={(event) => {
              scrollViewHeight.set(event.nativeEvent.layout.height);
            }}
            onContentSizeChange={(_width, height) => {
              contentHeight.set(height);
            }}
          >
            {wallets.map((wallet, index) => (
              <SortableWalletRow
                key={index}
                wallet={wallet}
                index={index}
                walletCount={wallets.length}
                active={index === selectedWalletId}
                canReorder={canReorder}
                isDragging={isDragging}
                activeIndex={activeIndex}
                targetIndex={targetIndex}
                dragOffsetY={dragOffsetY}
                dragScale={dragScale}
                isSettling={isSettling}
                itemHeight={itemHeight}
                itemCount={itemCount}
                scrollOffsetY={scrollOffsetY}
                dragStartScrollY={dragStartScrollY}
                lastTranslationY={lastTranslationY}
                nativeScrollGesture={nativeScrollGesture}
                mutedColor={muted}
                shadowColor={shadow}
                onDragStart={handleDragStart}
                onDragSwap={handleDragSwap}
                onDragCommit={handleDragCommit}
                onDragCancel={handleDragCancel}
                onSelectWallet={handleSelectWallet}
                onMeasureRowHeight={
                  index === 0 ? handleMeasureRowHeight : undefined
                }
              />
            ))}
          </Animated.ScrollView>
        </GestureDetector>
        <View className="p-6">
          <Button
            variant="secondary"
            size="lg"
            onPress={() => {
              router.dismissAll();
              router.navigate("/settings/wallets/setup");
            }}
            className="flex flex-row gap-2"
          >
            <NWCIcon />
            <Text className="text-secondary-foreground">Connect a Wallet</Text>
          </Button>
        </View>
      </View>
    </>
  );
}

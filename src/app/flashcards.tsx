// Swipe review. Right = "know it", left = "still learning". Tap to flip.
// Buttons do the same thing for people who prefer tapping or use a screen reader.

import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, Pressable, useWindowDimensions, View } from 'react-native';
import { Button, Empty, ProgressBar, Row, Screen, Txt } from '../components/legacy';
import { DECKS } from '../data/decks';
import flashcards from '../data/flashcards.json';
import { useHaptics } from '../hooks/useHaptics';
import { useTheme } from '../hooks/useTheme';
import { getCardStates, saveCardState } from '../lib/db';
import { XP } from '../lib/scoring';
import { isDue, newCardState, QUALITY, review } from '../lib/srs';
import { shuffle } from '../lib/random';
import { CardState, Flashcard, FlashDeck } from '../lib/types';
import { radius, space } from '../lib/theme';

const SESSION_MAX = 30;
const SWIPE_THRESHOLD = 110;
// Dragging updates `pan` from JS, so every animation on it uses the JS driver too
// (mixing native and JS drivers on one value crashes).

export default function FlashcardReview() {
  const { deck } = useLocalSearchParams<{ deck?: FlashDeck }>();
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const haptics = useHaptics();
  const { width } = useWindowDimensions();
  const [queue, setQueue] = useState<Flashcard[] | null>(null);
  const [states, setStates] = useState<Map<string, CardState>>(new Map());
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(0);
  const [total, setTotal] = useState(0);
  const [pan] = useState(() => new Animated.ValueXY());

  useEffect(() => {
    getCardStates(db).then((s) => {
      setStates(s);
      const cards = (flashcards as Flashcard[]).filter((c) => (!deck || c.deck === deck) && isDue(s.get(c.id)));
      const q = shuffle(cards).slice(0, SESSION_MAX);
      setQueue(q);
      setTotal(q.length);
    });
  }, [db, deck]);

  const card = queue?.[0];

  // Refs so the PanResponder (created once) always sees the latest handler.
  const gradeRef = useRef<(know: boolean) => void>(() => {});

  const grade = async (know: boolean) => {
    if (!card || !queue) return;
    const prev = states.get(card.id) ?? newCardState(card.id);
    const next = review(prev, know ? QUALITY.KNOW : QUALITY.AGAIN);
    setStates(new Map(states).set(card.id, next));
    await saveCardState(db, next, XP.flashcard);
    if (know) haptics.success();
    else haptics.tap();
    // Missed cards go to the back of the queue so you see them again this session.
    const rest = queue.slice(1);
    setQueue(know ? rest : [...rest, card]);
    if (know) setDone((d) => d + 1);
    setFlipped(false);
    pan.setValue({ x: 0, y: 0 });
  };
  useEffect(() => {
    gradeRef.current = grade;
  });

  const widthRef = useRef(width);
  useEffect(() => {
    widthRef.current = width;
  }, [width]);

  const fling = useCallback(
    (know: boolean) => {
      Animated.timing(pan, { toValue: { x: (know ? 1 : -1) * widthRef.current * 1.2, y: 0 }, duration: 200, useNativeDriver: false }).start(
        () => gradeRef.current(know),
      );
    },
    [pan],
  );

  // The handlers only run during gestures; refs are read then, not during render.
  // eslint-disable-next-line react-hooks/refs
  const [responder] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], { useNativeDriver: false }),
      onPanResponderRelease: (_, g) => {
        if (g.dx > SWIPE_THRESHOLD) fling(true);
        else if (g.dx < -SWIPE_THRESHOLD) fling(false);
        else Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
      },
    }),
  );

  const title = deck ? DECKS.find((d) => d.id === deck)?.title ?? 'Flashcards' : 'All due cards';

  if (!queue) return <Screen edges={[]}>{null}</Screen>;

  if (!card) {
    return (
      <Screen edges={[]}>
        <Stack.Screen options={{ title }} />
        <Empty
          icon="🎉"
          title={total ? 'Session complete!' : 'Nothing due right now'}
          body={total ? `You reviewed ${total} card${total === 1 ? '' : 's'}. Come back later for more.` : 'Cards come back when they are due. Great job staying on top of it!'}
        />
        <Button title="Done" onPress={() => router.back()} />
      </Screen>
    );
  }

  const rotate = pan.x.interpolate({ inputRange: [-width, 0, width], outputRange: ['-12deg', '0deg', '12deg'] });
  const knowOpacity = pan.x.interpolate({ inputRange: [0, SWIPE_THRESHOLD], outputRange: [0, 1], extrapolate: 'clamp' });
  const againOpacity = pan.x.interpolate({ inputRange: [-SWIPE_THRESHOLD, 0], outputRange: [1, 0], extrapolate: 'clamp' });

  return (
    <Screen edges={['bottom']} scroll={false}>
      <Stack.Screen options={{ title }} />
      <View style={{ gap: 6 }}>
        <Txt variant="caption" muted>
          {done}/{total} learned this session • {queue.length} left
        </Txt>
        <ProgressBar value={total ? done / total : 0} height={6} />
      </View>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <Animated.View
          {...responder.panHandlers}
          style={{ transform: [{ translateX: pan.x }, { translateY: pan.y }, { rotate }] }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={flipped ? `Answer: ${card.back}` : `Question: ${card.front}. Tap to reveal the answer.`}
            accessibilityHint="Swipe right if you know it, left if you're still learning"
            onPress={() => {
              setFlipped(!flipped);
              haptics.tap();
            }}
            style={{
              minHeight: 300,
              backgroundColor: flipped ? colors.accentSoft : colors.card,
              borderRadius: radius.lg,
              borderWidth: 1,
              borderColor: colors.border,
              padding: space.xl,
              alignItems: 'center',
              justifyContent: 'center',
              gap: space.md,
            }}
          >
            <Txt variant="caption" muted>
              {flipped ? 'ANSWER' : 'TAP TO FLIP'}
            </Txt>
            <Txt variant={flipped ? 'heading' : 'title'} center>
              {flipped ? card.back : card.front}
            </Txt>
          </Pressable>
          <Animated.View style={{ position: 'absolute', top: 16, left: 16, opacity: knowOpacity }}>
            <Txt variant="heading" color={colors.success}>
              KNOW IT ✓
            </Txt>
          </Animated.View>
          <Animated.View style={{ position: 'absolute', top: 16, right: 16, opacity: againOpacity }}>
            <Txt variant="heading" color={colors.danger}>
              ↺ AGAIN
            </Txt>
          </Animated.View>
        </Animated.View>
      </View>
      <Row>
        <Button title="Still learning" kind="secondary" onPress={() => fling(false)} style={{ flex: 1 }} />
        <Button title="Know it" onPress={() => fling(true)} style={{ flex: 1 }} />
      </Row>
    </Screen>
  );
}

// Swipe review: right = "Know it", left = "Not yet", tap to flip.
// The buttons do the same and show when the card will come back (Anki-style).

import { Stack, useLocalSearchParams } from 'expo-router';
import { goBack } from '../lib/nav';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useRef, useState } from 'react';
import { PanResponder, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { Confetti } from '../components/Confetti';
import { Mascot } from '../components/Mascot';
import { Button, EmptyState, Pressy, ProgressBar, Screen, SkeletonScreen, Txt } from '../components/ui';
import { DECKS } from '../data/decks';
import flashcards from '../data/flashcards.json';
import { useHaptics } from '../hooks/useHaptics';
import { getCardStates, saveCardState } from '../lib/db';
import { XP } from '../lib/scoring';
import { intervalLabel, newCardState, pickSession, QUALITY, review, SESSION } from '../lib/srs';
import { CardState, Flashcard, FlashDeck } from '../lib/types';
import { radius, space, useTheme } from '../theme';

const SWIPE = 110;

export default function FlashcardReview() {
  const { deck } = useLocalSearchParams<{ deck?: FlashDeck }>();
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const haptics = useHaptics();
  const reduceMotion = useReducedMotion();
  const { width } = useWindowDimensions();
  const [queue, setQueue] = useState<Flashcard[] | null>(null);
  const [states, setStates] = useState<Map<string, CardState>>(new Map());
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(0);
  const [total, setTotal] = useState(0);
  const tx = useSharedValue(0);
  const flip = useSharedValue(0);

  useEffect(() => {
    getCardStates(db).then((s) => {
      setStates(s);
      const cards = (flashcards as Flashcard[]).filter((c) => !deck || c.deck === deck);
      const q = pickSession(cards, s, deck ? SESSION.freshInDeck : SESSION.fresh);
      setQueue(q);
      setTotal(q.length);
    });
  }, [db, deck]);

  const card = queue?.[0];
  const prev = card ? (states.get(card.id) ?? newCardState(card.id)) : null;

  const grade = async (know: boolean) => {
    if (!card || !queue || !prev) return;
    const next = review(prev, know ? QUALITY.KNOW : QUALITY.AGAIN);
    setStates(new Map(states).set(card.id, next));
    await saveCardState(db, next, XP.flashcard);
    // Missed cards go to the back of the queue so you see them again this session.
    const rest = queue.slice(1);
    setQueue(know ? rest : [...rest, card]);
    if (know) setDone((d) => d + 1);
    setFlipped(false);
    flip.set(0);
    tx.set(0);
  };

  // Latest grade function for the gesture handlers, which are created once.
  const gradeRef = useRef(grade);
  useEffect(() => {
    gradeRef.current = grade;
  });
  const widthRef = useRef(width);
  useEffect(() => {
    widthRef.current = width;
  }, [width]);
  // Slides the card off-screen, then grades it. Kept in a ref for the gesture handlers.
  const flingRef = useRef<(know: boolean) => void>(() => {});
  const flying = useRef(false); // a fast double tap must not grade the next card too
  useEffect(() => {
    flingRef.current = (know: boolean) => {
      if (flying.current) return;
      flying.current = true;
      if (know) haptics.success();
      else haptics.tap();
      tx.set(withTiming((know ? 1 : -1) * widthRef.current * 1.3, { duration: 200 }));
      setTimeout(() => {
        flying.current = false;
        gradeRef.current(know);
      }, 200);
    };
  }, [haptics, tx]);

  // The handlers only run during gestures; refs are read then, not during render.
  // eslint-disable-next-line react-hooks/refs
  const [responder] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderMove: (_, g) => tx.set(g.dx),
      onPanResponderRelease: (_, g) => {
        if (g.dx > SWIPE) flingRef.current(true);
        else if (g.dx < -SWIPE) flingRef.current(false);
        else tx.set(withSpring(0));
      },
    }),
  );

  const toggleFlip = () => {
    haptics.select();
    const to = flipped ? 0 : 1;
    setFlipped(!flipped);
    flip.set(reduceMotion ? to : withTiming(to, { duration: 280 }));
  };

  const cardStyle = useAnimatedStyle(() => ({ transform: [{ translateX: tx.get() }, { rotate: `${tx.get() / 24}deg` }] }));
  const frontStyle = useAnimatedStyle(() => ({ transform: [{ perspective: 1000 }, { rotateY: `${flip.get() * 180}deg` }] }));
  const backStyle = useAnimatedStyle(() => ({ transform: [{ perspective: 1000 }, { rotateY: `${flip.get() * 180 + 180}deg` }] }));
  const knowStyle = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, tx.get() / SWIPE)) }));
  const againStyle = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, -tx.get() / SWIPE)) }));

  const title = deck ? (DECKS.find((d) => d.id === deck)?.title ?? 'Flashcards') : 'Flashcards';

  if (!queue) {
    return (
      <Screen>
        <SkeletonScreen rows={2} />
      </Screen>
    );
  }

  if (!card || !prev) {
    return (
      <Screen footer={total ? <Button title="Done" onPress={goBack} /> : undefined}>
        <Stack.Screen options={{ title }} />
        {total ? (
          <View style={{ alignItems: 'center', gap: space.md, paddingTop: space.xxxl }}>
            <Mascot size={150} mood="cheer" />
            <Txt variant="largeTitle" center accessibilityRole="header">
              Deck cleared!
            </Txt>
            <Txt variant="body" tone="secondary" center>
              You learned {done} card{done === 1 ? '' : 's'}. They’ll come back when it’s time to see them again.
            </Txt>
          </View>
        ) : (
          <EmptyState icon="checkCircle" title="Nothing due right now" body="Cards come back when they’re due. Nice job staying on top of it." actionLabel="Done" onAction={goBack} />
        )}
        {total > 0 && <Confetti count={40} />}
      </Screen>
    );
  }

  const againLabel = intervalLabel(review(prev, QUALITY.AGAIN));
  const knowLabel = intervalLabel(review(prev, QUALITY.KNOW));
  const face = {
    position: 'absolute' as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: radius.xl,
    padding: space.xl,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: space.sm,
    backfaceVisibility: 'hidden' as const,
    borderWidth: 2,
    borderBottomWidth: 6,
    borderColor: colors.border,
  };

  return (
    <Screen
      scroll={false}
      footer={
        <View style={{ flexDirection: 'row', gap: space.xs }}>
          <Button title={`Not yet, ${againLabel}`} kind="secondary" onPress={() => flingRef.current(false)} style={{ flex: 1 }} haptic="none" />
          <Button title={`Know it, ${knowLabel}`} onPress={() => flingRef.current(true)} style={{ flex: 1 }} haptic="none" />
        </View>
      }
    >
      <Stack.Screen options={{ title }} />
      <View style={{ gap: 6 }}>
        <Txt variant="footnote" tone="secondary" weight="600">
          {done} of {total} learned, {queue.length} left
        </Txt>
        <ProgressBar value={total ? done / total : 0} height={6} label="Session progress" />
      </View>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        {/* The rest of the deck, with the next card peeking out. */}
        {queue.slice(1, 3).map((c, i) => (
          <View key={c.id} style={{ position: 'absolute', alignSelf: 'center', left: (i + 1) * 12, right: (i + 1) * 12, height: 340, borderRadius: radius.xl, borderWidth: 2, borderBottomWidth: 6, borderColor: colors.border, backgroundColor: colors.surface, transform: [{ translateY: (i + 1) * 13 }], zIndex: -i - 1 }} />
        ))}
        <Animated.View {...responder.panHandlers} style={[{ height: 340 }, cardStyle]}>
          <Pressy
            onPress={toggleFlip}
            pressScale={0.98}
            accessibilityLabel={flipped ? `Answer: ${card.back}` : `Question: ${card.front}`}
            accessibilityHint="Double tap to flip. Swipe right if you know it, left if you’re still learning."
            style={{ flex: 1 }}
          >
            <Animated.View style={[face, { backgroundColor: colors.surface }, frontStyle]}>
              <Txt variant="footnote" tone="secondary" weight="600">
                Tap to flip
              </Txt>
              <Txt variant="title1" center>
                {card.front}
              </Txt>
            </Animated.View>
            <Animated.View style={[face, { backgroundColor: colors.accentSoft, borderColor: colors.accent }, backStyle]}>
              <Txt variant="footnote" tone="accent" weight="600">
                Answer
              </Txt>
              <Txt variant="title3" center>
                {card.back}
              </Txt>
            </Animated.View>
          </Pressy>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: space.md, left: space.md, backgroundColor: colors.successSoft, borderRadius: radius.sm, paddingHorizontal: space.xs, paddingVertical: 4 }, knowStyle]}>
            <Txt variant="headline" tone="success">
              Know it
            </Txt>
          </Animated.View>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: space.md, right: space.md, backgroundColor: colors.warningSoft, borderRadius: radius.sm, paddingHorizontal: space.xs, paddingVertical: 4 }, againStyle]}>
            <Txt variant="headline" tone="warning">
              Not yet
            </Txt>
          </Animated.View>
        </Animated.View>
      </View>
    </Screen>
  );
}

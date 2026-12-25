// Flip a card, then swipe: right = "Know it", left = "Not yet", tap to flip.
// The buttons do the same and show when the card will come back (Anki-style).

import { Stack, useLocalSearchParams } from 'expo-router';
import { goBack } from '../lib/nav';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useRef, useState } from 'react';
import { PanResponder, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { Confetti } from '../components/Confetti';
import { DECK_ICONS } from '../components/DeckStack';
import { Mascot } from '../components/Mascot';
import { Button, EmptyState, Icon, IconName, Pressy, ProgressBar, Screen, SkeletonScreen, Txt } from '../components/ui';
import { useKeys } from '../hooks/useKeys';
import { useSettings } from '../hooks/useSettings';
import { DECKS } from '../data/decks';
import flashcards from '../data/flashcards.json';
import { canSwap, DeckId, firstSentences, MISTAKES, mistakeCards, sides, StudyCard, withTip } from '../lib/cardDeck';
import { getCardStates, getMistakeIds, getQuestions, saveCardState, undoCardReview } from '../lib/db';
import { XP } from '../lib/scoring';
import { intervalLabel, newCardState, pickSession, QUALITY, review, SESSION } from '../lib/srs';
import { CardState, Flashcard, TOPICS } from '../lib/types';
import { inkOn, radius, space, useTheme } from '../theme';

const SWIPE = 110;

export default function FlashcardReview() {
  const { deck } = useLocalSearchParams<{ deck?: DeckId }>();
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const { settings, update } = useSettings();
  const [queue, setQueue] = useState<StudyCard[] | null>(null);
  const [states, setStates] = useState<Map<string, CardState>>(new Map());
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(0);
  /** The last grade, so a slip can be taken back. */
  const [last, setLast] = useState<{ queue: StudyCard[]; done: number; card: StudyCard; before: CardState | undefined } | null>(null);
  /** Cards missed at least once this session. */
  const [tricky, setTricky] = useState<StudyCard[]>([]);
  const [total, setTotal] = useState(0);
  const tx = useSharedValue(0);
  const flip = useSharedValue(0);

  useEffect(() => {
    getCardStates(db).then(async (s) => {
      setStates(s);
      const ids = deck === MISTAKES ? await getMistakeIds(db) : [];
      const cards = deck === MISTAKES ? mistakeCards(ids.length ? await getQuestions(db, { ids }) : []) : (flashcards as Flashcard[]).filter((c) => !deck || c.deck === deck).map(withTip);
      const q = pickSession(cards, s, deck ? SESSION.freshInDeck : SESSION.fresh);
      setQueue(q);
      setTotal(q.length);
    });
  }, [db, deck]);

  const card = queue?.[0];
  const prev = card ? (states.get(card.id) ?? newCardState(card.id)) : null;

  const grade = async (know: boolean) => {
    if (!card || !queue || !prev) return;
    setLast({ queue, done, card, before: states.get(card.id) });
    if (!know) setTricky((t) => (t.some((c) => c.id === card.id) ? t : [...t, card]));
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

  const undo = async () => {
    if (!last || flying.current) return;
    const { before, card: c } = last;
    await undoCardReview(db, c.id, before, XP.flashcard);
    const s = new Map(states);
    if (before) s.set(c.id, before);
    else s.delete(c.id);
    setStates(s);
    setQueue(last.queue);
    setDone(last.done);
    setLast(null);
    setFlipped(false);
    flip.set(0);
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
      tx.set(withTiming((know ? 1 : -1) * widthRef.current * 1.3, { duration: 200 }));
      setTimeout(() => {
        flying.current = false;
        gradeRef.current(know);
      }, 200);
    };
  }, [tx]);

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
    const to = flipped ? 0 : 1;
    setFlipped(!flipped);
    flip.set(reduceMotion ? to : withTiming(to, { duration: 280 }));
  };

  const showing = !!queue?.length;
  const answer = (know: boolean) => {
    if (showing && flipped) flingRef.current(know);
  };
  useKeys({
    ' ': () => showing && toggleFlip(),
    '1': () => answer(false),
    '2': () => answer(true),
    ArrowLeft: () => answer(false),
    ArrowRight: () => answer(true),
    u: () => undo(),
  });

  const cardStyle = useAnimatedStyle(() => ({ transform: [{ translateX: tx.get() }, { rotate: `${tx.get() / 24}deg` }] }));
  const frontStyle = useAnimatedStyle(() => ({ transform: [{ perspective: 1000 }, { rotateY: `${flip.get() * 180}deg` }] }));
  const backStyle = useAnimatedStyle(() => ({ transform: [{ perspective: 1000 }, { rotateY: `${flip.get() * 180 + 180}deg` }] }));
  const knowStyle = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, tx.get() / SWIPE)) }));
  const againStyle = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, -tx.get() / SWIPE)) }));

  const title = deck === MISTAKES ? 'Your mistakes' : deck ? (DECKS.find((d) => d.id === deck)?.title ?? 'Flashcards') : 'Flashcards';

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
          <View style={{ alignItems: 'center', gap: space.md, paddingTop: space.lg }}>
            <Mascot size={150} mood="cheer" />
            <Txt variant="largeTitle" center accessibilityRole="header">
              Session done!
            </Txt>
            <Txt variant="body" tone="secondary" center>
              You knew {done} card{done === 1 ? '' : 's'}. They’ll come back when it’s time to see them again.
            </Txt>
            {tricky.length > 0 && (
              <View style={{ alignSelf: 'stretch', gap: space.xs, paddingTop: space.md }}>
                <Txt variant="title3">These took more than one try</Txt>
                {tricky.map((c) => (
                  <View key={c.id} style={{ gap: 2, paddingVertical: space.sm, borderBottomWidth: 2, borderColor: colors.border }}>
                    <Txt variant="headline">{c.front}</Txt>
                    <Txt variant="callout" tone="secondary">
                      {c.back}
                    </Txt>
                    {c.tip && <Txt variant="callout">{c.tip}</Txt>}
                  </View>
                ))}
              </View>
            )}
          </View>
        ) : (
          <EmptyState icon="checkCircle" title="Nothing due right now" body="Cards come back when they’re due. Nice job staying on top of it." actionLabel="Done" onAction={goBack} />
        )}
        {total > 0 && <Confetti count={40} />}
      </Screen>
    );
  }

  const { front, back } = sides(card, settings.cardsSwapped);
  const swappable = !card.mine && canSwap(card.deck);
  const small = width < 350;
  // Long questions need more room than a port number, and a phone on its side has less.
  const cardHeight = Math.max(300, Math.min(card.mine ? 460 : 380, height - 330));
  // On a short screen, a long answer gets a shorter tip so nothing is cut off.
  const tip = card.tip && cardHeight < 400 && back.length + card.tip.length > 150 ? firstSentences(card.tip, 90) : card.tip;
  const deckAt = DECKS.findIndex((d) => d.id === card.deck);
  const deckTitle = card.mine ? TOPICS[card.mine].name : (DECKS[deckAt]?.title ?? 'Flashcards');
  const deckColor = card.mine ? colors.topics[card.mine - 1] : colors.topics[Math.max(0, deckAt) % 6];
  const icon = DECK_ICONS[card.mine ? MISTAKES : card.deck];
  const againLabel = intervalLabel(review(prev, QUALITY.AGAIN));
  const knowLabel = intervalLabel(review(prev, QUALITY.KNOW));
  const face = {
    position: 'absolute' as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: radius.xl,
    padding: small ? space.md : space.lg,
    paddingTop: space.md + 52,
    overflow: 'hidden' as const,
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
        !flipped ? (
          <Button title="Show answer" onPress={toggleFlip} />
        ) : (
        <View style={{ flexDirection: 'row', gap: space.xs }}>
          <Button title={`Not yet, ${againLabel}`} kind="secondary" onPress={() => flingRef.current(false)} style={{ flex: 1 }} />
          <Button title={`Know it, ${knowLabel}`} onPress={() => flingRef.current(true)} style={{ flex: 1 }} />
        </View>
        )
      }
    >
      <Stack.Screen options={{ title }} />
      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 36 }}>
          <Txt variant="footnote" tone="secondary" weight="600" style={{ flex: 1 }}>
            {done} of {total} done
          </Txt>
          {swappable && (
            <Pressy
              onPress={() => update({ cardsSwapped: !settings.cardsSwapped })}
              hitSlop={8}
              accessibilityLabel={settings.cardsSwapped ? 'Swap sides. Showing the answer first' : 'Swap sides. Showing the question first'}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 36, marginRight: last ? space.md : 0 }}
            >
              <Icon name="swap" size={17} color={colors.accent} />
              <Txt variant="subhead" weight="700" tone="accent">
                Swap sides
              </Txt>
            </Pressy>
          )}
          {last && (
            <Pressy onPress={undo} hitSlop={8} accessibilityLabel="Undo last card" style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 36 }}>
              <Icon name="undo" size={17} color={colors.accent} />
              <Txt variant="subhead" weight="700" tone="accent">
                Undo
              </Txt>
            </Pressy>
          )}
        </View>
        <ProgressBar value={total ? done / total : 0} height={6} label="Session progress" />
      </View>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        {/* The rest of the deck, with the next card peeking out. */}
        {queue.slice(1, 3).map((c, i) => (
          <View key={c.id} style={{ position: 'absolute', alignSelf: 'center', left: (i + 1) * 12, right: (i + 1) * 12, height: cardHeight, borderRadius: radius.xl, borderWidth: 2, borderBottomWidth: 6, borderColor: colors.border, backgroundColor: colors.surface, transform: [{ translateY: (i + 1) * 13 }], zIndex: -i - 1 }} />
        ))}
        <Animated.View {...responder.panHandlers} style={[{ height: cardHeight }, cardStyle]}>
          <Pressy
            onPress={toggleFlip}
            pressScale={0.98}
            accessibilityLabel={flipped ? `Answer: ${back}. ${card.tip ?? ''}` : `Question: ${front}`}
            accessibilityHint="Double tap to flip. Swipe right if you know it, left if you’re still learning."
            style={{ flex: 1 }}
          >
            <Animated.View style={[face, { backgroundColor: colors.surface }, frontStyle]}>
              <DeckStrip icon={icon} label={deckTitle} color={deckColor} />
              <Txt variant={front.length > 60 ? 'title3' : front.length > 24 ? 'title2' : 'title1'} center>
                {front}
              </Txt>
            </Animated.View>
            <Animated.View style={[face, { backgroundColor: colors.surface }, backStyle]}>
              <DeckStrip icon={icon} label="Answer" color={deckColor} />
              {front.length <= 60 && (cardHeight >= 400 || back.length + (tip?.length ?? 0) < 110) && (
                <Txt variant="footnote" tone="secondary" center>
                  {front}
                </Txt>
              )}
              <Txt variant={back.length > 90 && cardHeight < 400 ? 'callout' : back.length > 60 || small ? 'title3' : 'title2'} weight="700" center>
                {back}
              </Txt>
              {tip && (
                <View style={{ alignSelf: 'stretch', flexDirection: 'row', gap: space.xs, marginTop: space.xs, padding: space.sm, borderRadius: radius.md, backgroundColor: colors.surfaceMuted }}>
                  <Icon name="bulb" solid size={20} color={colors.warning} />
                  <Txt variant={tip.length > 120 ? 'footnote' : 'callout'} style={{ flex: 1 }}>
                    {tip}
                  </Txt>
                </View>
              )}
            </Animated.View>
          </Pressy>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 68, left: space.md, backgroundColor: colors.successSoft, borderRadius: radius.sm, paddingHorizontal: space.xs, paddingVertical: 4 }, knowStyle]}>
            <Txt variant="headline" tone="success">
              Know it
            </Txt>
          </Animated.View>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 68, right: space.md, backgroundColor: colors.warningSoft, borderRadius: radius.sm, paddingHorizontal: space.xs, paddingVertical: 4 }, againStyle]}>
            <Txt variant="headline" tone="warning">
              Not yet
            </Txt>
          </Animated.View>
        </Animated.View>
      </View>
    </Screen>
  );
}

/** The colored band across the top of a card, matching its deck. */
function DeckStrip({ icon, label, color }: { icon: IconName; label: string; color: string }) {
  const ink = inkOn(color);
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 54, backgroundColor: color, flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: space.md }}>
      <Icon name={icon} solid size={24} color={ink} />
      <Txt variant="headline" color={ink} numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ flex: 1 }}>
        {label}
      </Txt>
    </View>
  );
}

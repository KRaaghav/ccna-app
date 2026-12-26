// Page scaffolding: safe areas, scroll view, and a consistent large-title header
// for tab screens (same position on every tab).

import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, ScrollViewInstance, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDesk } from '../../hooks/useDesk';
import { GUTTER, PAGE, space, useTheme } from '../../theme';
import { TabHeader } from './TabHeader';
import { Txt } from './Text';

export function Screen({
  children,
  title,
  subtitle,
  headerRight,
  scroll = true,
  tab = false,
  footer,
  keyboard = false,
  background,
  ink,
  scrollRef,
  wide = false,
  band,
}: {
  children: React.ReactNode;
  /** Large title (tab screens). Stack screens use the navigation header instead. */
  title?: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  scroll?: boolean;
  /** Tab screens draw under the status bar themselves. */
  tab?: boolean;
  /** Pinned bottom area (e.g. a primary button). */
  footer?: React.ReactNode;
  keyboard?: boolean;
  /** Page color, when a screen isn't on the standard background. */
  background?: string;
  /** Title color to go with it. */
  ink?: string;
  scrollRef?: React.Ref<ScrollViewInstance>;
  /** Room for two columns on a large window. */
  wide?: boolean;
  /** A tab's own color, for the band behind its title. */
  band?: string;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const desk = useDesk();
  const header = title && band ? (
    <TabHeader title={title} subtitle={subtitle} right={headerRight} color={band} />
  ) : title ? (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.xs, marginTop: space.xs }}>
      <View style={{ flex: 1 }}>
        {subtitle ? (
          <Txt variant="subhead" tone="secondary" color={ink} weight="600">
            {subtitle}
          </Txt>
        ) : null}
        <Txt variant="largeTitle" color={ink} accessibilityRole="header" maxFontSizeMultiplier={1.5}>
          {title}
        </Txt>
      </View>
      {headerRight}
    </View>
  ) : null;
  const content = { padding: GUTTER, paddingBottom: space.xxxl * 2, gap: space.md, width: '100%' as const, maxWidth: wide ? 1240 : PAGE, alignSelf: 'center' as const };
  const body = scroll ? (
    <ScrollView ref={scrollRef} style={{ backgroundColor: background ?? colors.background }} contentContainerStyle={content} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
      {header}
      {children}
    </ScrollView>
  ) : (
    <View style={[{ flex: 1 }, content, { paddingBottom: GUTTER }]}>
      {header}
      {children}
    </View>
  );
  const inner = (
    <>
      {body}
      {footer ? (
        <View style={{ paddingHorizontal: GUTTER, paddingTop: space.sm, paddingBottom: space.sm, backgroundColor: colors.background }}>
          <View style={{ width: '100%', maxWidth: PAGE - 2 * GUTTER, alignSelf: 'center' }}>{footer}</View>
        </View>
      ) : null}
    </>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: band && !desk ? band : (background ?? colors.background) }} edges={tab ? ['top'] : ['bottom']}>
      {keyboard ? (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={tab ? 0 : insets.top + 44}>
          {inner}
        </KeyboardAvoidingView>
      ) : (
        inner
      )}
    </SafeAreaView>
  );
}

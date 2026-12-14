import type { ComponentProps, ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { F, useTheme, type Theme } from '../lib/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Icon({ name, size = 22, color }: { name: IconName; size?: number; color?: string }) {
  const t = useTheme();
  return <Ionicons name={name} size={size} color={color ?? t.ink} />;
}

type Weight = 'regular' | 'medium' | 'semibold' | 'bold';

export function T({ children, style, muted, size = 15, weight = 'regular', bold, center, color, numberOfLines }: {
  children: ReactNode; style?: StyleProp<TextStyle>; muted?: boolean; size?: number; weight?: Weight; bold?: boolean;
  center?: boolean; color?: string; numberOfLines?: number;
}) {
  const t = useTheme();
  const w: Weight = bold ? 'bold' : weight;
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[
        {
          color: color ?? (muted ? t.muted : t.ink),
          fontSize: size,
          lineHeight: Math.round(size * 1.55),
          fontFamily: F[w],
          textAlign: center ? 'center' : 'right',
          writingDirection: 'rtl',
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function Screen({ children, scroll = true, style }: { children: ReactNode; scroll?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const pad = { paddingBottom: insets.bottom + 28, paddingHorizontal: 18, paddingTop: 14, gap: 14 };
  if (!scroll) return <View style={[{ flex: 1, backgroundColor: t.bg }, pad, style]}>{children}</View>;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={[pad, style]} showsVerticalScrollIndicator={false}>
      {children}
    </ScrollView>
  );
}

export function card(t: Theme): ViewStyle {
  return {
    backgroundColor: t.surface,
    borderRadius: 20,
    padding: 16,
    gap: 10,
    borderWidth: t.dark ? StyleSheet.hairlineWidth : 0,
    borderColor: t.line,
    shadowColor: t.shadow,
    shadowOpacity: t.dark ? 0 : 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: t.dark ? 0 : 2,
  };
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  const t = useTheme();
  if (!onPress) return <View style={[card(t), style]}>{children}</View>;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [card(t), { transform: [{ scale: pressed ? 0.98 : 1 }] }, style]}>
      {children}
    </Pressable>
  );
}

export function Row({ children, style, gap = 8 }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[{ flexDirection: 'row-reverse', alignItems: 'center', gap }, style]}>{children}</View>;
}

export function Button({ title, onPress, kind = 'primary', icon, disabled, style }: {
  title: string; onPress: () => void; kind?: 'primary' | 'soft' | 'ghost' | 'danger'; icon?: IconName; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const bg = kind === 'primary' ? t.primary : kind === 'danger' ? t.wrong : kind === 'soft' ? t.primarySoft : 'transparent';
  const fg = kind === 'primary' ? t.primaryInk : kind === 'danger' ? '#fff' : t.primary;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        { backgroundColor: bg, paddingVertical: 14, paddingHorizontal: 18, borderRadius: 16, opacity: disabled ? 0.45 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
        kind === 'ghost' && { borderWidth: 1, borderColor: t.line },
        style,
      ]}
    >
      <Row gap={8} style={{ justifyContent: 'center' }}>
        {icon ? <Icon name={icon} size={19} color={fg} /> : null}
        <T weight="semibold" size={15} color={fg} center>{title}</T>
      </Row>
    </Pressable>
  );
}

export function Stat({ label, value, color }: { label: string; value: string | number; color?: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <T size={22} bold center color={color}>{value}</T>
      <T size={12} muted center>{label}</T>
    </View>
  );
}

export function Bar({ value, color, height = 8 }: { value: number; color?: string; height?: number }) {
  const t = useTheme();
  return (
    <View style={{ height, borderRadius: height, backgroundColor: t.surface2, overflow: 'hidden', flexDirection: 'row-reverse' }}>
      <View style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, backgroundColor: color ?? t.primary, borderRadius: height }} />
    </View>
  );
}

export function Chip({ title, active, onPress, icon }: { title: string; active?: boolean; onPress: () => void; icon?: IconName }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={{
        paddingVertical: 7, paddingHorizontal: 14, borderRadius: 999,
        backgroundColor: active ? t.primary : t.surface2,
        flexDirection: 'row-reverse', alignItems: 'center', gap: 6,
      }}
    >
      {icon ? <Icon name={icon} size={15} color={active ? t.primaryInk : t.ink2} /> : null}
      <T size={13} weight="medium" color={active ? t.primaryInk : t.ink2}>{title}</T>
    </Pressable>
  );
}

export function Segmented<V extends string>({ value, options, onChange }: { value: V; options: { value: V; label: string }[]; onChange: (v: V) => void }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row-reverse', backgroundColor: t.surface2, borderRadius: 14, padding: 4 }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} style={{ flex: 1, paddingVertical: 8, borderRadius: 11, backgroundColor: on ? t.surface : 'transparent' }}>
            <T size={13} weight={on ? 'semibold' : 'regular'} center color={on ? t.ink : t.muted}>{o.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <Row style={{ justifyContent: 'space-between', marginTop: 6 }}>
      <T size={17} bold>{children}</T>
      {action}
    </Row>
  );
}

export function IconBadge({ name, color, bg, size = 40 }: { name: IconName; color: string; bg: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 3, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={name} size={size * 0.5} color={color} />
    </View>
  );
}

export function ListRow({ title, sub, left, right, onPress, onLongPress }: {
  title: ReactNode; sub?: ReactNode; left?: ReactNode; right?: ReactNode; onPress?: () => void; onLongPress?: () => void;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => ({ paddingVertical: 12, paddingHorizontal: 18, backgroundColor: pressed ? t.surface2 : 'transparent' })}
    >
      <Row gap={14}>
        {left}
        <View style={{ flex: 1 }}>
          {typeof title === 'string' ? <T weight="semibold" size={15}>{title}</T> : title}
          {sub ? (typeof sub === 'string' ? <T muted size={12}>{sub}</T> : sub) : null}
        </View>
        {right}
      </Row>
    </Pressable>
  );
}

export function Divider() {
  const t = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: t.line, marginHorizontal: 18 }} />;
}

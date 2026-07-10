import { StyleSheet, type TextStyle } from "react-native";
import { colors } from "./colors";

/**
 * Supercell Magic — single family for the whole app.
 * Avoid fontWeight: this face is regular-only; weights can fall back to system fonts.
 */
export const fonts = {
  body: "SupercellMagic",
} as const;

/** Compact scale so display text stays on one line */
export const type = {
  xs: 10,
  sm: 11,
  md: 13,
  lg: 15,
  xl: 18,
  hero: 28,
  score: 32,
} as const;

export const font: TextStyle = {
  fontFamily: fonts.body,
};

export const markdownStyles = StyleSheet.create({
  body: {
    fontFamily: fonts.body,
    color: colors.secondaryLabel,
    fontSize: type.md,
    lineHeight: 20,
  },
  paragraph: {
    fontFamily: fonts.body,
    color: colors.secondaryLabel,
    fontSize: type.md,
    lineHeight: 20,
    marginTop: 0,
    marginBottom: 6,
  },
  strong: {
    fontFamily: fonts.body,
    color: colors.label,
  },
  em: {
    fontFamily: fonts.body,
    color: colors.secondaryLabel,
    fontStyle: "normal",
  },
  heading1: {
    fontFamily: fonts.body,
    color: colors.label,
    fontSize: type.lg,
    marginTop: 4,
    marginBottom: 6,
  },
  heading2: {
    fontFamily: fonts.body,
    color: colors.label,
    fontSize: type.md,
    marginTop: 4,
    marginBottom: 6,
  },
  heading3: {
    fontFamily: fonts.body,
    color: colors.label,
    fontSize: type.md,
    marginTop: 4,
    marginBottom: 4,
  },
  bullet_list: {
    marginBottom: 6,
  },
  ordered_list: {
    marginBottom: 6,
  },
  list_item: {
    fontFamily: fonts.body,
    color: colors.secondaryLabel,
    fontSize: type.md,
    marginBottom: 2,
  },
  bullet_list_icon: {
    color: colors.secondaryLabel,
    fontSize: type.md,
    marginRight: 6,
  },
  ordered_list_icon: {
    color: colors.secondaryLabel,
    fontFamily: fonts.body,
    fontSize: type.md,
    marginRight: 6,
  },
  code_inline: {
    fontFamily: fonts.body,
    backgroundColor: colors.tertiarySystemBackground,
    color: colors.label,
    fontSize: type.sm,
    paddingHorizontal: 4,
    borderRadius: 4,
  },
  fence: {
    fontFamily: fonts.body,
    backgroundColor: colors.tertiarySystemBackground,
    color: colors.label,
    fontSize: type.sm,
    padding: 10,
    borderRadius: 8,
    marginBottom: 6,
  },
  blockquote: {
    backgroundColor: colors.tertiarySystemBackground,
    borderLeftColor: colors.border,
    borderLeftWidth: 3,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 6,
  },
  link: {
    fontFamily: fonts.body,
    color: colors.label,
    textDecorationLine: "underline",
  },
  hr: {
    backgroundColor: colors.border,
    height: 1,
    marginVertical: 8,
  },
});
